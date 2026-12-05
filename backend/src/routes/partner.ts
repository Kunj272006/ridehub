import crypto from "crypto";
import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { getStore } from "../db/store.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { BookingRecord, ShopRecord, VehicleRecord } from "../types/domain.js";
import { InspectionRecord } from "../types/ai.js";

export const partnerRouter = Router();

async function resolvePartnerShop(req: Request): Promise<ShopRecord | null> {
  const store = getStore();
  if (req.user!.role === "admin" && typeof req.query.shopId === "string") {
    return store.findShopById(req.query.shopId);
  }
  return store.findShopByOwner(req.user!.id);
}

// POST /api/partner/apply - Authenticated customer submits a partner garage application (does NOT grant access to other partners)
partnerRouter.post("/apply", requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      shopName: z.string().trim().min(3).max(100),
      city: z.string().trim().min(2).max(60),
      area: z.string().trim().min(2).max(60),
      address: z.string().trim().min(5).max(200),
      planName: z.enum(["Monthly", "6 months", "Yearly"]).default("Yearly"),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: { code: "INVALID_PARTNER_APPLICATION", message: "Complete shop name, city, area, and address." } });
    }

    const store = getStore();
    const existing = await store.findShopByOwner(req.user!.id);
    if (existing) {
      return res.status(409).json({
        error: { code: "PARTNER_SHOP_EXISTS", message: "An operator shop already exists for this account." },
        shop: existing,
      });
    }

    const prices = { Monthly: 499, "6 months": 2499, Yearly: 4499 };
    const nowIso = new Date().toISOString();
    const newShop: ShopRecord = {
      id: `shop-${crypto.randomUUID().slice(0, 8)}`,
      ownerId: req.user!.id,
      name: parsed.data.shopName,
      tagline: "New HubX Applicant Garage",
      city: parsed.data.city,
      area: parsed.data.area,
      locality: parsed.data.area,
      address: parsed.data.address,
      lat: 15.4989,
      lng: 73.8278,
      isHubX: true,
      verifiedStatus: "pending",
      autoAcceptBookings: false,
      trust: { overall: 0, honesty: 0, condition: 0, punctuality: 0, communication: 0, reviewCount: 0 },
      plan: {
        name: parsed.data.planName,
        price: prices[parsed.data.planName],
        trialEndsAt: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString(),
        isActive: true,
      },
      images: ["/vehicles/activa-6g.jpg"],
      features: ["30-Day Trial Pending Verification"],
      reviews: [],
      createdAt: nowIso,
    };

    await store.createShop(newShop);
    return res.status(201).json({
      shop: newShop,
      message: "Partner application submitted for administrator approval. You will be notified once verified.",
    });
  } catch (err) {
    next(err);
  }
});

// All routes below require authenticated partner or admin role
partnerRouter.use(requireRole("partner", "admin"));

// GET /api/partner/overview - Derived strictly from DB records for the partner's own shop
partnerRouter.get("/overview", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const shop = await resolvePartnerShop(req);
    if (!shop) {
      return res.status(404).json({ error: { code: "SHOP_NOT_FOUND", message: "No partner shop associated with this account." } });
    }

    const store = getStore();
    const [allVehicles, shopBookings] = await Promise.all([
      store.listVehicles(),
      store.listBookings({ shopId: shop.id }),
    ]);

    const myVehicles = allVehicles.filter((v) => v.shopId === shop.id);
    const totalFleet = myVehicles.length;
    const availableVehicles = myVehicles.filter((v) => v.available && !v.maintenanceMode).length;
    const maintenanceVehicles = myVehicles.filter((v) => v.maintenanceMode).length;

    const activeRentals = shopBookings.filter((b) => b.status === "active").length;
    const confirmedBookings = shopBookings.filter((b) => b.status === "confirmed").length;
    const pendingRequests = shopBookings.filter((b) => b.status === "pending_partner_acceptance").length;
    const completedBookings = shopBookings.filter((b) => b.status === "completed").length;

    const revenueStatuses = new Set(["confirmed", "active", "completed"]);
    const paidBookings = shopBookings.filter((b) => revenueStatuses.has(b.status) && b.paymentStatus === "succeeded");
    const totalRevenue = paidBookings.reduce((sum, b) => sum + Math.max(0, b.total - b.deposit), 0);

    const todayStr = new Date().toISOString().slice(0, 10);
    const todayRevenue = paidBookings
      .filter((b) => b.bookedAt.slice(0, 10) === todayStr || b.pickupAt.slice(0, 10) === todayStr)
      .reduce((sum, b) => sum + Math.max(0, b.total - b.deposit), 0);

    const utilizationPercent =
      totalFleet > 0 ? Math.min(100, Math.round((activeRentals / totalFleet) * 1000) / 10) : 0;

    let openDisputes = 0;
    for (const b of shopBookings) {
      const insp = await store.getInspection(b.id);
      if (insp?.customerDisputed && insp.status !== "resolved") {
        openDisputes += 1;
      }
    }

    const trialEndsMs = shop.plan?.trialEndsAt ? new Date(shop.plan.trialEndsAt).getTime() : 0;
    const trialDaysRemaining = trialEndsMs > Date.now() ? Math.ceil((trialEndsMs - Date.now()) / (24 * 3600 * 1000)) : 0;

    res.json({
      shop,
      metrics: {
        totalFleet,
        availableVehicles,
        maintenanceVehicles,
        activeRentals,
        confirmedBookings,
        pendingRequests,
        completedBookings,
        totalRevenue,
        todayRevenue,
        utilizationPercent,
        openDisputes,
        trialDaysRemaining,
      },
      vehicles: myVehicles,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/partner/vehicles
partnerRouter.get("/vehicles", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const shop = await resolvePartnerShop(req);
    if (!shop) return res.status(404).json({ error: { code: "SHOP_NOT_FOUND", message: "Partner shop not found." } });
    const store = getStore();
    const vehicles = (await store.listVehicles()).filter((v) => v.shopId === shop.id);
    res.json({ vehicles, shop });
  } catch (err) {
    next(err);
  }
});

// POST /api/partner/vehicles
partnerRouter.post("/vehicles", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const shop = await resolvePartnerShop(req);
    if (!shop) return res.status(404).json({ error: { code: "SHOP_NOT_FOUND", message: "Partner shop not found." } });

    const schema = z.object({
      type: z.enum(["scooty", "bike", "car"]),
      model: z.string().trim().min(2).max(120),
      brand: z.string().trim().min(2).max(60),
      year: z.number().int().min(2015).max(new Date().getFullYear() + 1),
      regNumber: z.string().trim().min(4).max(20).optional(),
      fuel: z.string().trim().min(2).max(30),
      mileage: z.string().trim().min(2).max(40),
      transmission: z.string().trim().min(2).max(40),
      condition: z.enum(["Mint", "Good", "Fair"]).default("Mint"),
      damageNotes: z.string().trim().max(400).default("Inspected clean vehicle."),
      accessories: z.array(z.string()).default(["ISI Helmet"]),
      imageUrl: z.string().trim().optional(),
      pricePerHour: z.number().positive().max(10000),
      pricePerDay: z.number().positive().max(100000),
      deposit: z.number().min(0).max(100000),
      dynamicPriceTag: z.string().trim().max(40).optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: { code: "INVALID_VEHICLE_DATA", message: "All vehicle specifications, valid rates, and deposit are required." },
      });
    }

    const d = parsed.data;
    if (d.pricePerDay < d.pricePerHour) {
      return res.status(400).json({
        error: { code: "INVALID_PRICING", message: "Daily rate cannot be lower than hourly rate." },
      });
    }

    const defaultImg =
      d.type === "scooty"
        ? "/vehicles/activa-6g.jpg"
        : d.type === "car"
          ? "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=900&q=80"
          : "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=900&q=80";

    const img = d.imageUrl && d.imageUrl.length > 0 ? d.imageUrl : defaultImg;

    const newVehicle: VehicleRecord = {
      id: `veh-${crypto.randomUUID().slice(0, 8)}`,
      shopId: shop.id,
      type: d.type,
      model: d.model,
      brand: d.brand,
      year: d.year,
      regNumber: d.regNumber || `GA-01-RH-${crypto.randomInt(1000, 9999)}`,
      fuel: d.fuel,
      mileage: d.mileage,
      transmission: d.transmission,
      condition: d.condition,
      damageNotes: d.damageNotes,
      accessories: d.accessories,
      images: [img],
      walkaroundSections: [
        { key: "exterior", label: "Exterior & Body", imageUrl: img, notes: d.damageNotes, status: "Inspected" },
        { key: "odometer", label: "Odometer & Fuel", imageUrl: img, notes: "Checked at onboarding.", status: "Verified" },
        { key: "tyres", label: "Tyres & Brakes", imageUrl: img, notes: "Tread & brakes verified.", status: "OK" },
        { key: "engine", label: "Engine Health", imageUrl: img, notes: "Serviced and ready.", status: "Ready" },
      ],
      pricePerHour: d.pricePerHour,
      pricePerDay: d.pricePerDay,
      deposit: d.deposit,
      available: true,
      maintenanceMode: false,
      dynamicPriceTag: d.dynamicPriceTag,
      rating: 0,
      totalTrips: 0,
      createdAt: new Date().toISOString(),
    };

    const store = getStore();
    await store.createVehicle(newVehicle);
    res.status(201).json({ vehicle: newVehicle });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/partner/vehicles/:id
partnerRouter.patch("/vehicles/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const shop = await resolvePartnerShop(req);
    if (!shop) return res.status(404).json({ error: { code: "SHOP_NOT_FOUND", message: "Partner shop not found." } });

    const store = getStore();
    const vehicle = await store.findVehicleById(String(req.params.id));
    if (!vehicle) return res.status(404).json({ error: { code: "VEHICLE_NOT_FOUND", message: "Vehicle not found." } });
    if (vehicle.shopId !== shop.id && req.user!.role !== "admin") {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "Cannot modify another partner's vehicle." } });
    }

    const schema = z.object({
      model: z.string().trim().min(2).max(120).optional(),
      brand: z.string().trim().min(2).max(60).optional(),
      type: z.enum(["scooty", "bike", "car"]).optional(),
      fuel: z.string().trim().min(2).max(30).optional(),
      mileage: z.string().trim().min(2).max(40).optional(),
      transmission: z.string().trim().min(2).max(40).optional(),
      condition: z.enum(["Mint", "Good", "Fair"]).optional(),
      damageNotes: z.string().trim().max(400).optional(),
      pricePerHour: z.number().positive().max(10000).optional(),
      pricePerDay: z.number().positive().max(100000).optional(),
      deposit: z.number().min(0).max(100000).optional(),
      available: z.boolean().optional(),
      maintenanceMode: z.boolean().optional(),
      dynamicPriceTag: z.string().trim().max(40).optional(),
      imageUrl: z.string().trim().optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: { code: "INVALID_UPDATE", message: "Invalid vehicle update fields." } });
    }

    const updates: Partial<VehicleRecord> = { ...parsed.data };
    if (parsed.data.imageUrl) {
      updates.images = [parsed.data.imageUrl];
      delete (updates as Record<string, unknown>).imageUrl;
    }

    const nextHourly = updates.pricePerHour ?? vehicle.pricePerHour;
    const nextDaily = updates.pricePerDay ?? vehicle.pricePerDay;
    if (nextDaily < nextHourly) {
      return res.status(400).json({ error: { code: "INVALID_PRICING", message: "Daily rate must be >= hourly rate." } });
    }

    const updated = await store.updateVehicle(vehicle.id, updates);
    res.json({ vehicle: updated });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/partner/vehicles/:id
partnerRouter.delete("/vehicles/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const shop = await resolvePartnerShop(req);
    if (!shop) return res.status(404).json({ error: { code: "SHOP_NOT_FOUND", message: "Partner shop not found." } });

    const store = getStore();
    const vehicle = await store.findVehicleById(String(req.params.id));
    if (!vehicle) return res.status(404).json({ error: { code: "VEHICLE_NOT_FOUND", message: "Vehicle not found." } });
    if (vehicle.shopId !== shop.id && req.user!.role !== "admin") {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "Cannot delete another partner's vehicle." } });
    }

    const activeConflicts = (await store.listBookings({ vehicleId: vehicle.id })).filter((b) =>
      ["pending_partner_acceptance", "confirmed", "active"].includes(b.status)
    );
    if (activeConflicts.length > 0) {
      return res.status(409).json({
        error: {
          code: "VEHICLE_HAS_ACTIVE_BOOKINGS",
          message: "Cannot delete a vehicle with active, confirmed, or pending bookings. Mark it under maintenance instead.",
        },
      });
    }

    await store.deleteVehicle(vehicle.id);
    res.json({ deleted: true, vehicleId: vehicle.id });
  } catch (err) {
    next(err);
  }
});

// GET /api/partner/bookings - Strictly scoped to partner's own shop
partnerRouter.get("/bookings", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const shop = await resolvePartnerShop(req);
    if (!shop) return res.status(404).json({ error: { code: "SHOP_NOT_FOUND", message: "Partner shop not found." } });

    const store = getStore();
    const [bookings, vehicles] = await Promise.all([
      store.listBookings({ shopId: shop.id }),
      store.listVehicles(),
    ]);
    const vMap = new Map(vehicles.map((v) => [v.id, v]));

    const hydrated = bookings.map((b: BookingRecord) => ({
      ...b,
      vehicle: vMap.get(b.vehicleId) || null,
      vehicleModel: vMap.get(b.vehicleId)?.model || "Unavailable Vehicle",
    }));

    res.json({ bookings: hydrated });
  } catch (err) {
    next(err);
  }
});

// Booking lifecycle actions by Partner
async function handlePartnerBookingTransition(
  req: Request,
  res: Response,
  next: NextFunction,
  allowedFrom: BookingRecord["status"][],
  nextStatus: BookingRecord["status"],
  extra?: (req: Request, booking: BookingRecord) => Partial<BookingRecord>
) {
  try {
    const shop = await resolvePartnerShop(req);
    if (!shop) return res.status(404).json({ error: { code: "SHOP_NOT_FOUND", message: "Partner shop not found." } });

    const store = getStore();
    const booking = await store.findBookingById(String(req.params.id));
    if (!booking) return res.status(404).json({ error: { code: "BOOKING_NOT_FOUND", message: "Booking not found." } });
    if (booking.shopId !== shop.id && req.user!.role !== "admin") {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "Cannot manage another shop's booking." } });
    }
    if (!allowedFrom.includes(booking.status)) {
      return res.status(400).json({
        error: { code: "INVALID_STATE_TRANSITION", message: `Cannot transition booking from ${booking.status} to ${nextStatus}.` },
      });
    }

    const updated = await store.updateBooking(booking.id, {
      status: nextStatus,
      ...(extra ? extra(req, booking) : {}),
    });

    res.json({ booking: updated });
  } catch (err) {
    next(err);
  }
}

partnerRouter.post("/bookings/:id/accept", (req, res, next) =>
  handlePartnerBookingTransition(req, res, next, ["pending_partner_acceptance"], "confirmed")
);

partnerRouter.post("/bookings/:id/reject", (req, res, next) =>
  handlePartnerBookingTransition(req, res, next, ["pending_partner_acceptance", "confirmed"], "rejected", (r, b) => ({
    rejectionReason: typeof r.body?.reason === "string" && r.body.reason.trim() ? r.body.reason.trim() : "Rejected by partner",
    refundAmount: b.total,
    refundPercentage: 100,
  }))
);

partnerRouter.post("/bookings/:id/handover", (req, res, next) =>
  handlePartnerBookingTransition(req, res, next, ["confirmed"], "active")
);

partnerRouter.post("/bookings/:id/complete", (req, res, next) =>
  handlePartnerBookingTransition(req, res, next, ["active"], "completed")
);

// POST /api/partner/subscription
partnerRouter.post("/subscription", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const shop = await resolvePartnerShop(req);
    if (!shop) return res.status(404).json({ error: { code: "SHOP_NOT_FOUND", message: "Partner shop not found." } });
    const schema = z.object({ planName: z.enum(["Monthly", "6 months", "Yearly"]) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: { code: "INVALID_PLAN", message: "Invalid HubX plan." } });

    const prices = { Monthly: 499, "6 months": 2499, Yearly: 4499 };
    const store = getStore();
    const updated = await store.updateShop(shop.id, {
      isHubX: true,
      plan: {
        name: parsed.data.planName,
        price: prices[parsed.data.planName],
        trialEndsAt: shop.plan?.trialEndsAt || new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString(),
        isActive: true,
      },
    });

    res.json({ shop: updated });
  } catch (err) {
    next(err);
  }
});

// POST /api/partner/inspections/:bookingId/review
partnerRouter.post("/inspections/:bookingId/review", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const shop = await resolvePartnerShop(req);
    if (!shop) return res.status(404).json({ error: { code: "SHOP_NOT_FOUND", message: "Partner shop not found." } });

    const store = getStore();
    const booking = await store.findBookingById(String(req.params.bookingId));
    if (!booking) return res.status(404).json({ error: { code: "BOOKING_NOT_FOUND", message: "Booking not found." } });
    if (booking.shopId !== shop.id && req.user!.role !== "admin") {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "Access denied." } });
    }

    const existing = await store.getInspection(booking.id);
    if (!existing) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Inspection not found." } });

    const deduction = Math.max(0, Number(req.body.deductionProposal || 0));
    const notes = typeof req.body.notes === "string" ? req.body.notes.trim() : "";

    const updated: InspectionRecord = {
      ...existing,
      shopkeeperDeductionProposal: deduction,
      shopkeeperNotes: notes,
      status: deduction > 0 ? "customer_response" : "resolved",
      resolvedAt: deduction === 0 ? new Date().toISOString() : undefined,
    };
    await store.saveInspection(updated);
    res.json({ record: updated });
  } catch (err) {
    next(err);
  }
});
