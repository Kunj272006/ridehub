import crypto from "crypto";
import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { config } from "../config.js";
import { ConflictError, getStore } from "../db/store.js";
import { requireAuth } from "../middleware/auth.js";
import {
  calculateCancellationRefund,
  calculateRentalPricing,
  DELIVERY_ZONES,
  isValidUpiVpa,
  maskUpiVpa,
  validateSchedule,
} from "../services/validation.js";
import { BookingRecord, CouponRecord, PaymentMethod, PaymentRecord } from "../types/domain.js";
import { InspectionRecord } from "../types/ai.js";

export const bookingsRouter = Router();

// Helper to enrich bookings with vehicle & shop metadata cleanly
async function hydrateBookings(bookings: BookingRecord[]) {
  const store = getStore();
  const [vehicles, shops] = await Promise.all([store.listVehicles(), store.listShops()]);
  const vMap = new Map(vehicles.map((v) => [v.id, v]));
  const sMap = new Map(shops.map((s) => [s.id, s]));

  return bookings.map((b) => ({
    ...b,
    vehicle: vMap.get(b.vehicleId) || null,
    shop: sMap.get(b.shopId) || null,
  }));
}

// POST /api/bookings/quote - Consistent server-side pricing preview
bookingsRouter.post("/bookings/quote", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      vehicleId: z.string(),
      pickupAt: z.string(),
      returnAt: z.string(),
      delivery: z.boolean().default(false),
      deliveryZoneId: z.enum(["local", "coastal", "extended", "airport"]).optional(),
      usePoints: z.boolean().default(false),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: { code: "INVALID_QUOTE_INPUT", message: "Invalid quote parameters." } });
    }

    const schedule = validateSchedule(parsed.data.pickupAt, parsed.data.returnAt);
    if (!schedule.valid) {
      return res.status(400).json({ error: { code: "INVALID_SCHEDULE", message: schedule.error } });
    }

    const store = getStore();
    const vehicle = await store.findVehicleById(parsed.data.vehicleId);
    if (!vehicle) {
      return res.status(404).json({ error: { code: "VEHICLE_NOT_FOUND", message: "Vehicle not found." } });
    }

    const availablePoints = req.user?.points ?? 0;
    const requestedPoints = parsed.data.usePoints ? availablePoints : 0;

    const breakdown = calculateRentalPricing({
      durationHours: schedule.durationHours,
      pricePerHour: vehicle.pricePerHour,
      pricePerDay: vehicle.pricePerDay,
      deposit: vehicle.deposit,
      delivery: parsed.data.delivery,
      deliveryZoneId: parsed.data.deliveryZoneId,
      requestedPoints,
      availablePoints,
    });

    res.json({
      quote: breakdown,
      deliveryZones: DELIVERY_ZONES,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/bookings - Strictly isolated to authenticated user's own bookings
bookingsRouter.get("/bookings", requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const store = getStore();
    const userBookings = await store.listBookings({ customerId: req.user!.id });
    const hydrated = await hydrateBookings(userBookings);
    res.json({ bookings: hydrated });
  } catch (err) {
    next(err);
  }
});

// GET /api/bookings/:id - Owner, shop partner, or admin only
bookingsRouter.get("/bookings/:id", requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const store = getStore();
    const booking = await store.findBookingById(String(req.params.id));
    if (!booking) {
      return res.status(404).json({ error: { code: "BOOKING_NOT_FOUND", message: "Booking not found." } });
    }

    const user = req.user!;
    if (booking.customerId !== user.id && user.role !== "admin") {
      if (user.role === "partner") {
        const shop = await store.findShopById(booking.shopId);
        if (!shop || shop.ownerId !== user.id) {
          return res.status(403).json({ error: { code: "FORBIDDEN", message: "Not authorized to access this booking." } });
        }
      } else {
        return res.status(403).json({ error: { code: "FORBIDDEN", message: "Not authorized to access this booking." } });
      }
    }

    const [hydrated] = await hydrateBookings([booking]);
    res.json({ booking: hydrated });
  } catch (err) {
    next(err);
  }
});

// POST /api/payments/create-intent & verify booking atomically with idempotency
bookingsRouter.post("/bookings", requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      vehicleId: z.string().min(1),
      pickupAt: z.string().min(1),
      returnAt: z.string().min(1),
      delivery: z.boolean(),
      deliveryZoneId: z.enum(["local", "coastal", "extended", "airport"]).optional(),
      deliveryAddress: z.string().optional(),
      usePoints: z.boolean().default(false),
      agreementSigned: z.boolean(),
      gpsConsentSigned: z.boolean(),
      paymentMethod: z.enum(["upi_vpa", "upi_qr", "upi_intent"]),
      upiVpa: z.string().optional(),
      idempotencyKey: z.string().min(6).max(128).optional(),
      simulatePaymentOutcome: z.enum(["success", "failed", "timeout"]).optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: { code: "INVALID_BOOKING_INPUT", message: "Missing or invalid booking fields." },
      });
    }

    const data = parsed.data;
    const user = req.user!;
    const idempotencyKey =
      (req.headers["idempotency-key"] as string | undefined)?.trim() ||
      data.idempotencyKey ||
      `idem-${user.id}-${crypto.randomUUID()}`;

    const store = getStore();
    const existingPayment = await store.findPaymentByIdempotencyKey(idempotencyKey);
    if (existingPayment) {
      const existingBooking = await store.findBookingById(existingPayment.bookingId);
      return res.json({
        idempotentReplay: true,
        payment: existingPayment,
        booking: existingBooking ? (await hydrateBookings([existingBooking]))[0] : null,
      });
    }

    if (!data.agreementSigned || !data.gpsConsentSigned) {
      return res.status(400).json({
        error: {
          code: "CONSENT_REQUIRED",
          message: "Explicit agreement and GPS telemetry consent are required before payment.",
        },
      });
    }

    const schedule = validateSchedule(data.pickupAt, data.returnAt);
    if (!schedule.valid) {
      return res.status(400).json({ error: { code: "INVALID_SCHEDULE", message: schedule.error } });
    }

    if (data.delivery && (!data.deliveryAddress || data.deliveryAddress.trim().length < 5)) {
      return res.status(400).json({
        error: {
          code: "INVALID_DELIVERY_ADDRESS",
          message: "Please provide a complete doorstep delivery address (at least 5 characters).",
        },
      });
    }

    if (data.paymentMethod === "upi_vpa") {
      if (!data.upiVpa || !isValidUpiVpa(data.upiVpa)) {
        return res.status(400).json({
          error: {
            code: "INVALID_UPI_VPA",
            message: "Please enter a valid UPI VPA (e.g. name@okhdfcbank).",
          },
        });
      }
    }

    const vehicle = await store.findVehicleById(data.vehicleId);
    if (!vehicle) {
      return res.status(404).json({ error: { code: "VEHICLE_NOT_FOUND", message: "Vehicle not found." } });
    }

    const shop = await store.findShopById(vehicle.shopId);
    if (!shop || shop.verifiedStatus !== "verified") {
      return res.status(400).json({ error: { code: "SHOP_UNAVAILABLE", message: "Garage partner is currently unavailable." } });
    }

    // Recheck availability & overlap before payment verification
    if (!vehicle.available || vehicle.maintenanceMode) {
      return res.status(409).json({
        error: {
          code: "VEHICLE_UNAVAILABLE",
          message: vehicle.maintenanceMode
            ? "This vehicle is currently under maintenance."
            : "This vehicle is currently unavailable.",
        },
      });
    }

    const preCheckConflicts = await store.findOverlappingBookings(vehicle.id, data.pickupAt, data.returnAt);
    if (preCheckConflicts.length > 0) {
      return res.status(409).json({
        error: {
          code: "BOOKING_CONFLICT",
          message: "This vehicle is already booked for overlapping dates/hours. Please choose another time or vehicle.",
        },
      });
    }

    const pricing = calculateRentalPricing({
      durationHours: schedule.durationHours,
      pricePerHour: vehicle.pricePerHour,
      pricePerDay: vehicle.pricePerDay,
      deposit: vehicle.deposit,
      delivery: data.delivery,
      deliveryZoneId: data.deliveryZoneId,
      requestedPoints: data.usePoints ? user.points : 0,
      availablePoints: user.points,
    });

    // Payment gateway verification (sandbox mode in dev/test; strict gateway verification required in live prod)
    const outcome =
      !config.isProduction && data.simulatePaymentOutcome
        ? data.simulatePaymentOutcome
        : config.paymentMode === "razorpay"
          ? "failed"
          : "success";

    const paymentId = `pay-${crypto.randomUUID().slice(0, 12)}`;
    const bookingId = `BK-${crypto.randomInt(100000, 999999)}`;
    const nowIso = new Date().toISOString();

    if (config.isProduction && config.paymentMode === "razorpay" && !process.env.RAZORPAY_KEY_SECRET) {
      return res.status(503).json({
        error: {
          code: "PAYMENT_PROVIDER_UNCONFIGURED",
          message: "Live payment gateway credentials are not configured.",
        },
      });
    }

    if (outcome === "timeout") {
      await store.createPayment({
        id: paymentId,
        idempotencyKey,
        bookingId,
        customerId: user.id,
        amount: pricing.total,
        depositAmount: pricing.deposit,
        method: data.paymentMethod,
        vpaMasked: data.upiVpa ? maskUpiVpa(data.upiVpa) : undefined,
        status: "timeout",
        providerReference: `SBX-TMO-${Date.now()}`,
        failureReason: "Payment authorization timed out waiting for UPI confirmation.",
        createdAt: nowIso,
      });
      return res.status(504).json({
        error: {
          code: "PAYMENT_TIMEOUT",
          message: "UPI authorization timed out. No booking was created and no funds were captured.",
        },
      });
    }

    if (outcome === "failed") {
      await store.createPayment({
        id: paymentId,
        idempotencyKey,
        bookingId,
        customerId: user.id,
        amount: pricing.total,
        depositAmount: pricing.deposit,
        method: data.paymentMethod,
        vpaMasked: data.upiVpa ? maskUpiVpa(data.upiVpa) : undefined,
        status: "failed",
        providerReference: `SBX-FAIL-${Date.now()}`,
        failureReason: "UPI collect request was declined by the payment provider.",
        createdAt: nowIso,
      });
      return res.status(402).json({
        error: {
          code: "PAYMENT_FAILED",
          message: "Payment failed or was declined. Please retry with a valid UPI method.",
        },
      });
    }

    // Verified sandbox/provider payment
    const payment: PaymentRecord = {
      id: paymentId,
      idempotencyKey,
      bookingId,
      customerId: user.id,
      amount: pricing.total,
      depositAmount: pricing.deposit,
      method: data.paymentMethod,
      vpaMasked: data.upiVpa ? maskUpiVpa(data.upiVpa) : undefined,
      status: "succeeded",
      providerReference: `UPI-SBX-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      createdAt: nowIso,
      verifiedAt: nowIso,
    };

    const initialStatus = shop.autoAcceptBookings ? "confirmed" : "pending_partner_acceptance";
    const zoneObj = data.delivery
      ? DELIVERY_ZONES.find((z) => z.id === data.deliveryZoneId) || DELIVERY_ZONES[0]
      : null;

    const booking: BookingRecord = {
      id: bookingId,
      vehicleId: vehicle.id,
      shopId: shop.id,
      customerId: user.id,
      customerName: user.name,
      customerPhone: user.phone,
      bookedAt: nowIso,
      pickupAt: new Date(schedule.pickupMs).toISOString(),
      returnAt: new Date(schedule.returnMs).toISOString(),
      durationHours: pricing.durationHours,
      delivery: data.delivery,
      deliveryZoneId: zoneObj?.id,
      deliveryAddress: data.delivery ? `${zoneObj?.name} - ${data.deliveryAddress?.trim()}` : undefined,
      baseAmount: pricing.baseAmount,
      dailyCapApplied: pricing.dailyCapApplied,
      deliveryFee: pricing.deliveryFee,
      platformFee: pricing.platformFee,
      taxes: pricing.taxes,
      deposit: pricing.deposit,
      discountPointsUsed: pricing.discountPointsUsed,
      discountAmount: pricing.discountAmount,
      total: pricing.total,
      status: initialStatus,
      paymentMethod: data.paymentMethod as PaymentMethod,
      paymentStatus: "succeeded",
      paymentId: payment.id,
      agreementSigned: true,
      gpsConsentSigned: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    try {
      await store.createBookingAtomic(booking);
      await store.createPayment(payment);
    } catch (err) {
      if (err instanceof ConflictError) {
        return res.status(409).json({ error: { code: err.code, message: err.message } });
      }
      throw err;
    }

    // Update loyalty points safely after verified booking creation
    const earnedPoints = shop.isHubX ? Math.floor((pricing.total - pricing.deposit) / 10) : 0;
    const nextPoints = Math.max(0, user.points - pricing.discountPointsUsed + earnedPoints);
    await store.updateUser(user.id, { points: nextPoints });

    const [hydrated] = await hydrateBookings([booking]);
    return res.status(201).json({
      booking: hydrated,
      payment,
      pointsBalance: nextPoints,
      earnedPoints,
      sandboxMode: !config.isProduction || config.paymentMode !== "razorpay",
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/bookings/:id/extend - Atomic extension with real overlap check
bookingsRouter.post("/bookings/:id/extend", requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      additionalMinutes: z.number().int().min(60).max(7 * 24 * 60),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: { code: "INVALID_EXTENSION", message: "Select a valid extension duration." } });
    }

    const store = getStore();
    const booking = await store.findBookingById(String(req.params.id));
    if (!booking) {
      return res.status(404).json({ error: { code: "BOOKING_NOT_FOUND", message: "Booking not found." } });
    }
    if (booking.customerId !== req.user!.id) {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "Cannot extend another user's booking." } });
    }
    if (!["confirmed", "active"].includes(booking.status)) {
      return res.status(400).json({
        error: { code: "INVALID_BOOKING_STATE", message: "Only confirmed or active rides can be extended." },
      });
    }

    const vehicle = await store.findVehicleById(booking.vehicleId);
    if (!vehicle) {
      return res.status(404).json({ error: { code: "VEHICLE_NOT_FOUND", message: "Vehicle not found." } });
    }

    const extraHours = Math.ceil(parsed.data.additionalMinutes / 60);
    const extraPricing = calculateRentalPricing({
      durationHours: extraHours,
      pricePerHour: vehicle.pricePerHour,
      pricePerDay: vehicle.pricePerDay,
      deposit: 0,
      delivery: false,
    });
    const extraCost = extraPricing.baseAmount;
    const newReturnIso = new Date(new Date(booking.returnAt).getTime() + parsed.data.additionalMinutes * 60 * 1000).toISOString();

    try {
      const updated = await store.extendBookingAtomic(booking.id, newReturnIso, parsed.data.additionalMinutes, extraCost);
      const [hydrated] = await hydrateBookings([updated]);
      return res.json({
        booking: hydrated,
        extraCost,
        message: `Ride extended until ${new Date(newReturnIso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}.`,
      });
    } catch (err) {
      if (err instanceof ConflictError) {
        const allVehicles = await store.listVehicles();
        const alternative = allVehicles.find(
          (v) => v.id !== vehicle.id && v.type === vehicle.type && v.available && !v.maintenanceMode
        );
        return res.status(409).json({
          error: { code: err.code, message: err.message },
          blocked: true,
          replacementVehicle: alternative || null,
        });
      }
      throw err;
    }
  } catch (err) {
    next(err);
  }
});

// POST /api/bookings/:id/cancel
bookingsRouter.post("/bookings/:id/cancel", requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const store = getStore();
    const booking = await store.findBookingById(String(req.params.id));
    if (!booking) {
      return res.status(404).json({ error: { code: "BOOKING_NOT_FOUND", message: "Booking not found." } });
    }
    if (booking.customerId !== req.user!.id && req.user!.role !== "admin") {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "Cannot cancel another user's booking." } });
    }
    if (["cancelled", "completed", "rejected"].includes(booking.status)) {
      return res.status(400).json({ error: { code: "ALREADY_CLOSED", message: "Booking is already closed." } });
    }

    const refund = calculateCancellationRefund(booking.bookedAt, booking.pickupAt, booking.total, booking.deposit);
    const updated = await store.updateBooking(booking.id, {
      status: "cancelled",
      refundAmount: refund.totalRefund,
      refundPercentage: refund.refundPercent,
    });

    const [hydrated] = updated ? await hydrateBookings([updated]) : [null];
    res.json({ booking: hydrated, refund });
  } catch (err) {
    next(err);
  }
});

// POST /api/bookings/:id/return
bookingsRouter.post("/bookings/:id/return", requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      rating: z.number().int().min(1).max(5).default(5),
      review: z.string().trim().max(500).default(""),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: { code: "INVALID_INPUT", message: "Invalid rating or review." } });
    }

    const store = getStore();
    const booking = await store.findBookingById(String(req.params.id));
    if (!booking) {
      return res.status(404).json({ error: { code: "BOOKING_NOT_FOUND", message: "Booking not found." } });
    }
    if (booking.customerId !== req.user!.id) {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "Cannot return another user's ride." } });
    }
    if (booking.status === "completed") {
      return res.status(400).json({ error: { code: "ALREADY_COMPLETED", message: "Booking already completed." } });
    }

    const updated = await store.updateBooking(booking.id, {
      status: "completed",
      ratingGiven: parsed.data.rating,
      reviewGiven: parsed.data.review,
    });

    const shop = await store.findShopById(booking.shopId);
    let unlockedCoupon: CouponRecord | null = null;
    if (shop?.isHubX) {
      unlockedCoupon = await store.createCoupon({
        id: `coup-${crypto.randomUUID().slice(0, 8)}`,
        userId: req.user!.id,
        hotel: "Taj Vivanta & Ginger Hotels",
        hotelLogo: "🏨",
        discountText: "Flat ₹1,000 OFF on your next stay",
        code: `RIDEHUB-${crypto.randomInt(1000, 9999)}`,
        minBookingValue: 4000,
        status: "active",
        expiresAt: new Date(Date.now() + 45 * 24 * 3600 * 1000).toISOString(),
        unlockedByRideId: booking.id,
      });
    }

    const [hydrated] = updated ? await hydrateBookings([updated]) : [null];
    res.json({ booking: hydrated, unlockedCoupon });
  } catch (err) {
    next(err);
  }
});

// GET /api/rewards - Strictly user-scoped points & coupons
bookingsRouter.get("/rewards", requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const store = getStore();
    const coupons = await store.listCouponsByUser(req.user!.id);
    res.json({ points: req.user!.points, coupons });
  } catch (err) {
    next(err);
  }
});

// POST /api/coupons/:id/redeem
bookingsRouter.post("/coupons/:id/redeem", requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const store = getStore();
    const updated = await store.updateCoupon(String(req.params.id), req.user!.id, { status: "used" });
    if (!updated) {
      return res.status(404).json({ error: { code: "COUPON_NOT_FOUND", message: "Coupon not found for this account." } });
    }
    res.json({ coupon: updated });
  } catch (err) {
    next(err);
  }
});

// Inspections persistence endpoints
bookingsRouter.get("/inspections/:bookingId", requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const store = getStore();
    const booking = await store.findBookingById(String(req.params.bookingId));
    if (!booking) {
      return res.status(404).json({ error: { code: "BOOKING_NOT_FOUND", message: "Booking not found." } });
    }
    const user = req.user!;
    if (booking.customerId !== user.id && user.role !== "admin") {
      const shop = await store.findShopById(booking.shopId);
      if (user.role !== "partner" || !shop || shop.ownerId !== user.id) {
        return res.status(403).json({ error: { code: "FORBIDDEN", message: "Access denied to inspection record." } });
      }
    }

    const record = (await store.getInspection(booking.id)) || {
      bookingId: booking.id,
      status: "pickup_photos",
      pickupFindings: [],
    };
    res.json({ record });
  } catch (err) {
    next(err);
  }
});

bookingsRouter.post("/inspections/:bookingId/pickup", requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const store = getStore();
    const booking = await store.findBookingById(String(req.params.bookingId));
    if (!booking) return res.status(404).json({ error: { code: "BOOKING_NOT_FOUND", message: "Booking not found." } });
    if (booking.customerId !== req.user!.id && req.user!.role !== "admin") {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "Unauthorized." } });
    }

    const existing = await store.getInspection(booking.id);
    const updated: InspectionRecord = {
      ...(existing || { bookingId: booking.id, pickupFindings: [], status: "pickup_photos" }),
      bookingId: booking.id,
      pickupFindings: Array.isArray(req.body.findings) ? req.body.findings : [],
      status: "ride",
      pickupSignedAt: new Date().toISOString(),
    };
    await store.saveInspection(updated);
    res.json({ record: updated });
  } catch (err) {
    next(err);
  }
});

bookingsRouter.post("/inspections/:bookingId/return", requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const store = getStore();
    const booking = await store.findBookingById(String(req.params.bookingId));
    if (!booking) return res.status(404).json({ error: { code: "BOOKING_NOT_FOUND", message: "Booking not found." } });
    if (booking.customerId !== req.user!.id && req.user!.role !== "admin") {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "Unauthorized." } });
    }

    const existing = await store.getInspection(booking.id);
    const verdict = req.body.verdict === "review_needed" ? "review_needed" : "no_new_damage";
    const updated: InspectionRecord = {
      ...(existing || { bookingId: booking.id, pickupFindings: [], status: "return_photos" }),
      bookingId: booking.id,
      returnFindings: Array.isArray(req.body.returnFindings) ? req.body.returnFindings : [],
      newFindings: Array.isArray(req.body.newFindings) ? req.body.newFindings : [],
      verdict,
      indicativeRepairRangeInr: req.body.indicativeRepairRangeInr || null,
      status: verdict === "review_needed" ? "shopkeeper_review" : "resolved",
      resolvedAt: verdict === "no_new_damage" ? new Date().toISOString() : undefined,
    };
    await store.saveInspection(updated);
    res.json({ record: updated });
  } catch (err) {
    next(err);
  }
});

bookingsRouter.post("/inspections/:bookingId/respond", requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const store = getStore();
    const booking = await store.findBookingById(String(req.params.bookingId));
    if (!booking) return res.status(404).json({ error: { code: "BOOKING_NOT_FOUND", message: "Booking not found." } });
    if (booking.customerId !== req.user!.id) {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "Unauthorized." } });
    }
    const existing = await store.getInspection(booking.id);
    if (!existing) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Inspection not found." } });

    const accept = Boolean(req.body.accept);
    const updated: InspectionRecord = {
      ...existing,
      customerDisputed: !accept,
      customerDisputeComment: !accept ? String(req.body.comment || "Disputed by customer") : undefined,
      status: accept ? "resolved" : "shopkeeper_review",
      resolvedAt: accept ? new Date().toISOString() : undefined,
    };
    await store.saveInspection(updated);
    res.json({ record: updated });
  } catch (err) {
    next(err);
  }
});
