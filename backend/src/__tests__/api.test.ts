import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import http from "node:http";
import { createApp } from "../app.js";
import { memoryDevStore } from "../db/store.js";
import { config } from "../config.js";
import {
  normalizeIndianPhone,
  isValidUpiVpa,
  validateSchedule,
  calculateRentalPricing,
} from "../services/validation.js";

let server: http.Server;
let baseUrl = "";

async function request(
  path: string,
  options: RequestInit & { cookie?: string; token?: string } = {}
): Promise<{ status: number; headers: Headers; body: any; rawCookie?: string }> {
  const headers = new Headers(options.headers || {});
  if (options.cookie) headers.set("Cookie", options.cookie);
  if (options.token) headers.set("Authorization", `Bearer ${options.token}`);
  if (options.body && typeof options.body === "string" && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers,
  });

  const setCookie = res.headers.get("set-cookie") || undefined;
  const contentType = res.headers.get("content-type") || "";
  const body = contentType.includes("application/json") ? await res.json() : await res.text();
  return { status: res.status, headers: res.headers, body, rawCookie: setCookie };
}

beforeAll(async () => {
  config.allowDevOtpPreview = true;
  config.allowDemoMode = false;
  const app = createApp();
  await new Promise<void>((resolve) => {
    server = app.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      if (addr && typeof addr === "object") {
        baseUrl = `http://127.0.0.1:${addr.port}`;
      }
      resolve();
    });
  });
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

beforeEach(() => {
  memoryDevStore.reset();
});

describe("Validation & Pricing Utilities", () => {
  it("validates Indian mobile numbers and rejects alphabetic or malformed inputs", () => {
    expect(normalizeIndianPhone("abcdefghij").valid).toBe(false);
    expect(normalizeIndianPhone("1234567890").valid).toBe(false); // starts with 1
    expect(normalizeIndianPhone("987654321").valid).toBe(false); // 9 digits
    expect(normalizeIndianPhone("9876543210")).toMatchObject({
      valid: true,
      e164: "+919876543210",
      display: "+91 98765 43210",
    });
    expect(normalizeIndianPhone("+91 98765-43210")).toMatchObject({
      valid: true,
      e164: "+919876543210",
    });
  });

  it("validates UPI VPAs strictly", () => {
    expect(isValidUpiVpa("")).toBe(false);
    expect(isValidUpiVpa("not-a-upi-id")).toBe(false);
    expect(isValidUpiVpa("a@b")).toBe(false);
    expect(isValidUpiVpa("aarav.sharma@okhdfcbank")).toBe(true);
    expect(isValidUpiVpa("9876543210@ybl")).toBe(true);
  });

  it("validates pickup and return schedules and rejects past, reversed, or zero durations", () => {
    const now = new Date("2026-12-05T10:00:00+05:30").getTime();
    expect(validateSchedule("2020-01-01T10:00:00+05:30", "2020-01-02T10:00:00+05:30", now).valid).toBe(false);
    expect(validateSchedule("2026-12-06T10:00:00+05:30", "2026-12-05T10:00:00+05:30", now).valid).toBe(false);
    expect(validateSchedule("2026-12-06T10:00:00+05:30", "2026-12-06T10:00:00+05:30", now).valid).toBe(false);
    expect(validateSchedule("", "", now).valid).toBe(false);

    // Midnight/year-end rollover 4 hours from Dec 31 22:00 IST -> Jan 1 02:00 IST
    const dec31 = "2026-12-31T22:00:00+05:30";
    const jan1 = new Date(new Date(dec31).getTime() + 4 * 3600 * 1000).toISOString();
    const validRes = validateSchedule(dec31, jan1, now);
    expect(validRes.valid).toBe(true);
    expect(validRes.durationHours).toBe(4);
  });

  it("caps hourly rental at daily rate when 9-12 hours exceed daily rate", () => {
    const twelveHr = calculateRentalPricing({
      durationHours: 12,
      pricePerHour: 99,
      pricePerDay: 799,
      deposit: 1500,
      delivery: false,
    });
    expect(twelveHr.baseAmount).toBe(799);
    expect(twelveHr.dailyCapApplied).toBe(true);
    expect(twelveHr.platformFee).toBe(30);
    expect(twelveHr.total).toBe(799 + 30 + 1500);

    const fourHr = calculateRentalPricing({
      durationHours: 4,
      pricePerHour: 99,
      pricePerDay: 799,
      deposit: 1500,
      delivery: false,
    });
    expect(fourHr.baseAmount).toBe(396);
    expect(fourHr.dailyCapApplied).toBe(false);
  });
});

describe("P0 Security: OTP Auth Lifecycle, RBAC & Data Isolation", () => {
  it("does not sign user in on /otp/send, rejects alphabetic phone, and enforces server-side OTP verification", async () => {
    // Reject alphabetic phone
    const badPhone = await request("/api/auth/otp/send", {
      method: "POST",
      body: JSON.stringify({ name: "Test User", email: "test@example.com", phone: "abcdefghij" }),
    });
    expect(badPhone.status).toBe(400);

    // Send OTP with valid phone -> authenticated must still be false
    const sendRes = await request("/api/auth/otp/send", {
      method: "POST",
      body: JSON.stringify({ name: "New Rider", email: "newrider@example.com", phone: "9811122233" }),
    });
    expect(sendRes.status).toBe(200);
    expect(sendRes.body.authenticated).toBe(false);
    expect(sendRes.body.devOtpPreview).toMatch(/^\d{6}$/);

    // Session endpoint must still report unauthenticated
    const preSession = await request("/api/auth/session");
    expect(preSession.body.authenticated).toBe(false);
    expect(preSession.body.user).toBeNull();

    // Resend cooldown enforced
    const cooldownRes = await request("/api/auth/otp/send", {
      method: "POST",
      body: JSON.stringify({ name: "New Rider", email: "newrider@example.com", phone: "9811122233" }),
    });
    expect(cooldownRes.status).toBe(429);

    // Hardcoded 1234 rejected
    const wrongOtp = await request("/api/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify({ phone: "9811122233", otp: "123456" }),
    });
    expect([400, 401]).toContain(wrongOtp.status);

    // Correct OTP authenticates and awards welcome points ONLY now, with isolated empty bookings
    const verifyRes = await request("/api/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify({ phone: "9811122233", otp: sendRes.body.devOtpPreview }),
    });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.authenticated).toBe(true);
    expect(verifyRes.body.user.points).toBe(100);
    expect(verifyRes.body.user.role).toBe("customer");

    const token = verifyRes.body.sessionToken;
    const myBookings = await request("/api/bookings", { token });
    expect(myBookings.status).toBe(200);
    expect(myBookings.body.bookings).toHaveLength(0); // Never leaks Aarav Sharma's BK-8921!

    // Logout revokes session
    const logoutRes = await request("/api/auth/logout", { method: "POST", token });
    expect(logoutRes.status).toBe(200);
    const afterLogout = await request("/api/bookings", { token });
    expect(afterLogout.status).toBe(401);
  });

  it("blocks unauthenticated and customer access to partner/admin endpoints and gates demo-login", async () => {
    expect((await request("/api/partner/overview")).status).toBe(401);
    expect((await request("/api/admin/overview")).status).toBe(401);
    expect((await request("/api/auth/demo-login", { method: "POST", body: JSON.stringify({ userId: "user-shop-1" }) })).status).toBe(403);

    // Authenticate as customer
    const otpSend = await request("/api/auth/otp/send", {
      method: "POST",
      body: JSON.stringify({ email: "aarav.sharma@ridehub.in", phone: "9876543210" }),
    });
    const custLogin = await request("/api/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify({ phone: "9876543210", otp: otpSend.body.devOtpPreview }),
    });
    const custToken = custLogin.body.sessionToken;

    expect((await request("/api/partner/overview", { token: custToken })).status).toBe(403);
    expect((await request("/api/admin/overview", { token: custToken })).status).toBe(403);
    expect((await request("/api/ai/insights", { method: "POST", token: custToken, body: JSON.stringify({}) })).status).toBe(403);

    // Authenticate as partner Vikram Malhotra
    const partnerSend = await request("/api/auth/otp/send", {
      method: "POST",
      body: JSON.stringify({ email: "vikram@royalmoto.in", phone: "9822011223" }),
    });
    const partnerLogin = await request("/api/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify({ phone: "9822011223", otp: partnerSend.body.devOtpPreview }),
    });
    const partnerToken = partnerLogin.body.sessionToken;

    const overview = await request("/api/partner/overview", { token: partnerToken });
    expect(overview.status).toBe(200);
    expect(overview.body.shop.id).toBe("shop-1");
    expect(overview.body.metrics.totalFleet).toBe(2);
    expect(overview.body.metrics.activeRentals).toBe(1);
    expect(overview.body.metrics.utilizationPercent).toBe(50);

    // Partner cannot access Admin endpoints or delete another partner's vehicle
    expect((await request("/api/admin/overview", { token: partnerToken })).status).toBe(403);
    expect((await request("/api/partner/vehicles/veh-2", { method: "DELETE", token: partnerToken })).status).toBe(403);
  });
});

describe("CORS, Search Isolation, Overlap Prevention, Idempotency & AI Honest Unavailable", () => {
  it("handles CORS for production origin and rejects unknown origins", async () => {
    const allowed = await request("/api/health", { headers: { Origin: "https://ridehub-teal.vercel.app" } });
    expect(allowed.headers.get("access-control-allow-origin")).toBe("https://ridehub-teal.vercel.app");

    const blocked = await request("/api/health", { headers: { Origin: "https://evil.example.com" } });
    expect(blocked.status).toBe(403);
  });

  it("matches Calangute and isolates Goa hubs from Bengaluru hubs", async () => {
    const calangute = await request("/api/vehicles?location=Calangute,%20Goa");
    expect(calangute.status).toBe(200);
    expect(calangute.body.vehicles.length).toBeGreaterThan(0);
    expect(calangute.body.vehicles.every((v: any) => v.shopCity === "Goa")).toBe(true);

    const panajiShops = await request("/api/shops?location=Panaji,%20Goa");
    expect(panajiShops.status).toBe(200);
    expect(panajiShops.body.shops.some((s: any) => s.city === "Bengaluru")).toBe(false);
  });

  it("prevents overlapping reservations and enforces UPI VPA + idempotency", async () => {
    const otpSend = await request("/api/auth/otp/send", {
      method: "POST",
      body: JSON.stringify({ email: "aarav.sharma@ridehub.in", phone: "9876543210" }),
    });
    const login = await request("/api/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify({ phone: "9876543210", otp: otpSend.body.devOtpPreview }),
    });
    const token = login.body.sessionToken;

    const pickupAt = new Date(Date.now() + 2 * 3600 * 1000).toISOString();
    const returnAt = new Date(Date.now() + 6 * 3600 * 1000).toISOString();

    // Invalid UPI VPA rejected
    const badVpa = await request("/api/bookings", {
      method: "POST",
      token,
      body: JSON.stringify({
        vehicleId: "veh-1",
        pickupAt,
        returnAt,
        delivery: false,
        agreementSigned: true,
        gpsConsentSigned: true,
        paymentMethod: "upi_vpa",
        upiVpa: "not-a-upi-id",
      }),
    });
    expect(badVpa.status).toBe(400);

    // Overlapping reservation on veh-1 (already active in seed BK-8921 for next 4h) rejected with 409
    const conflict = await request("/api/bookings", {
      method: "POST",
      token,
      body: JSON.stringify({
        vehicleId: "veh-1",
        pickupAt,
        returnAt,
        delivery: false,
        agreementSigned: true,
        gpsConsentSigned: true,
        paymentMethod: "upi_vpa",
        upiVpa: "aarav@okhdfcbank",
      }),
    });
    expect(conflict.status).toBe(409);

    // Book non-conflicting veh-4 with idempotency key
    const idemKey = "test-idem-booking-1";
    const first = await request("/api/bookings", {
      method: "POST",
      token,
      headers: { "Idempotency-Key": idemKey },
      body: JSON.stringify({
        vehicleId: "veh-4",
        pickupAt,
        returnAt,
        delivery: true,
        deliveryZoneId: "coastal",
        deliveryAddress: "Candolim Beach Road, Goa",
        agreementSigned: true,
        gpsConsentSigned: true,
        paymentMethod: "upi_vpa",
        upiVpa: "aarav@okhdfcbank",
      }),
    });
    expect(first.status).toBe(201);
    expect(first.body.booking.platformFee).toBe(30);
    expect(first.body.booking.deliveryFee).toBe(179);

    // Duplicate payment submission with same idempotencyKey returns original booking without double-charging
    const replay = await request("/api/bookings", {
      method: "POST",
      token,
      headers: { "Idempotency-Key": idemKey },
      body: JSON.stringify({
        vehicleId: "veh-4",
        pickupAt,
        returnAt,
        delivery: true,
        deliveryZoneId: "coastal",
        deliveryAddress: "Candolim Beach Road, Goa",
        agreementSigned: true,
        gpsConsentSigned: true,
        paymentMethod: "upi_vpa",
        upiVpa: "aarav@okhdfcbank",
      }),
    });
    expect(replay.status).toBe(200);
    expect(replay.body.idempotentReplay).toBe(true);
    expect(replay.body.booking.id).toBe(first.body.booking.id);
  });

  it("supports POST on all AI endpoints and returns honest 503 when GEMINI_API_KEY is unconfigured", async () => {
    const partnerSend = await request("/api/auth/otp/send", {
      method: "POST",
      body: JSON.stringify({ email: "vikram@royalmoto.in", phone: "9822011223" }),
    });
    const partnerLogin = await request("/api/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify({ phone: "9822011223", otp: partnerSend.body.devOtpPreview }),
    });
    const partnerToken = partnerLogin.body.sessionToken;

    const insights = await request("/api/ai/insights", { method: "POST", token: partnerToken, body: JSON.stringify({}) });
    const priceRec = await request("/api/ai/price-recommend", { method: "POST", token: partnerToken, body: JSON.stringify({}) });
    const reviews = await request("/api/ai/analyze-reviews", { method: "POST", token: partnerToken, body: JSON.stringify({}) });
    const assist = await request("/api/ai/assist", { method: "POST", body: JSON.stringify({ prompt: "What vehicles are in Goa?" }) });

    expect(insights.status).toBe(503);
    expect(insights.body.error.code).toBe("AI_UNAVAILABLE");
    expect(priceRec.status).toBe(503);
    expect(reviews.status).toBe(503);
    expect(assist.status).toBe(503);
  });
});

describe("Booking Extensions, Cancellations, Partner CRUD, Admin Review & Prod DB Guard", () => {
  async function loginPhone(phone: string, email: string) {
    const otpSend = await request("/api/auth/otp/send", {
      method: "POST",
      body: JSON.stringify({ phone, email }),
    });
    expect(otpSend.status).toBe(200);
    const verify = await request("/api/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify({ phone, otp: otpSend.body.devOtpPreview }),
    });
    expect(verify.status).toBe(200);
    return verify.body.sessionToken as string;
  }

  it("enforces OTP lockout after 5 wrong attempts", async () => {
    const otpSend = await request("/api/auth/otp/send", {
      method: "POST",
      body: JSON.stringify({ phone: "9899900011", email: "lockout@ridehub.in" }),
    });
    expect(otpSend.status).toBe(200);

    for (let i = 0; i < 5; i += 1) {
      const failRes = await request("/api/auth/otp/verify", {
        method: "POST",
        body: JSON.stringify({ phone: "9899900011", otp: "000000" }),
      });
      expect([400, 401, 429]).toContain(failRes.status);
    }

    const lockedRes = await request("/api/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify({ phone: "9899900011", otp: otpSend.body.devOtpPreview }),
    });
    expect(lockedRes.status).toBe(429);
  });

  it("handles ride extension, cancellation refund tiers, and return coupon unlock", async () => {
    const token = await loginPhone("9876543210", "aarav.sharma@ridehub.in");

    // Seed BK-8921 is active; extend by 60 mins
    const extendOk = await request("/api/bookings/BK-8921/extend", {
      method: "POST",
      token,
      body: JSON.stringify({ additionalMinutes: 60 }),
    });
    expect(extendOk.status).toBe(200);
    expect(extendOk.body.booking.isExtended).toBe(true);
    expect(extendOk.body.booking.extendedMinutes).toBe(60);

    // Book veh-4 in future and cancel it -> should compute positive refund + transition to cancelled
    const pickupAt = new Date(Date.now() + 12 * 3600 * 1000).toISOString();
    const returnAt = new Date(Date.now() + 16 * 3600 * 1000).toISOString();
    const created = await request("/api/bookings", {
      method: "POST",
      token,
      body: JSON.stringify({
        vehicleId: "veh-4",
        pickupAt,
        returnAt,
        delivery: false,
        agreementSigned: true,
        gpsConsentSigned: true,
        paymentMethod: "upi_vpa",
        upiVpa: "aarav@okhdfcbank",
      }),
    });
    expect(created.status).toBe(201);
    const createdId = created.body.booking.id;

    const cancelled = await request(`/api/bookings/${createdId}/cancel`, {
      method: "POST",
      token,
    });
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.booking.status).toBe("cancelled");
    expect(cancelled.body.refund.totalRefund).toBeGreaterThanOrEqual(created.body.booking.deposit);

    // Complete active ride BK-8921 and verify coupon unlock
    const returned = await request("/api/bookings/BK-8921/return", {
      method: "POST",
      token,
      body: JSON.stringify({ rating: 5, review: "Smooth pickup and return." }),
    });
    expect(returned.status).toBe(200);
    expect(returned.body.booking.status).toBe("completed");
    expect(returned.body.unlockedCoupon).toBeDefined();
  });

  it("supports partner fleet CRUD with active booking protection and booking lifecycle", async () => {
    const partnerToken = await loginPhone("9822011223", "vikram@royalmoto.in");

    // Attempt deleting veh-1 which has active BK-8921 -> must be blocked 409
    const delBlocked = await request("/api/partner/vehicles/veh-1", {
      method: "DELETE",
      token: partnerToken,
    });
    expect(delBlocked.status).toBe(409);

    // Create new vehicle -> update -> delete
    const createdVeh = await request("/api/partner/vehicles", {
      method: "POST",
      token: partnerToken,
      body: JSON.stringify({
        type: "bike",
        brand: "Yamaha",
        model: "MT-15 V2",
        year: 2025,
        fuel: "Petrol",
        mileage: "45 km/l",
        transmission: "6-Speed",
        condition: "Mint",
        damageNotes: "Brand new addition",
        accessories: ["Full Face Helmet"],
        pricePerHour: 149,
        pricePerDay: 999,
        deposit: 2000,
      }),
    });
    expect(createdVeh.status).toBe(201);
    const newVehId = createdVeh.body.vehicle.id;

    const patchedVeh = await request(`/api/partner/vehicles/${newVehId}`, {
      method: "PATCH",
      token: partnerToken,
      body: JSON.stringify({ maintenanceMode: true, available: false }),
    });
    expect(patchedVeh.status).toBe(200);
    expect(patchedVeh.body.vehicle.maintenanceMode).toBe(true);

    const deletedVeh = await request(`/api/partner/vehicles/${newVehId}`, {
      method: "DELETE",
      token: partnerToken,
    });
    expect(deletedVeh.status).toBe(200);
    expect(deletedVeh.body.deleted).toBe(true);
  });

  it("supports admin KYC verification bonus and partner onboarding approval", async () => {
    // Customer applies to become partner
    const applicantToken = await loginPhone("9812345678", "applicant@ridehub.in");
    const applyRes = await request("/api/partner/apply", {
      method: "POST",
      token: applicantToken,
      body: JSON.stringify({
        shopName: "Miramar Scooters",
        city: "Goa",
        area: "Miramar",
        address: "Shop 4, Miramar Circle",
        planName: "Yearly",
      }),
    });
    expect(applyRes.status).toBe(201);
    const newShopId = applyRes.body.shop.id;

    // Login as admin
    const adminToken = await loginPhone("9000010001", "admin@ridehub.in");
    const overview = await request("/api/admin/overview", { token: adminToken });
    expect(overview.status).toBe(200);
    const applicantUser = overview.body.users.find((u: any) => u.email === "applicant@ridehub.in");
    expect(applicantUser).toBeDefined();

    // Approve KYC -> grants +150 bonus once
    const kycOk = await request(`/api/admin/kyc/${applicantUser.id}/review`, {
      method: "POST",
      token: adminToken,
      body: JSON.stringify({ status: "Verified" }),
    });
    expect(kycOk.status).toBe(200);
    expect(kycOk.body.user.docsStatus).toBe("Verified");
    expect(kycOk.body.user.points).toBe(250); // 100 signup + 150 KYC bonus

    // Approve partner application -> promotes user to partner
    const shopOk = await request(`/api/admin/partners/${newShopId}/verify`, {
      method: "POST",
      token: adminToken,
      body: JSON.stringify({ verifiedStatus: "verified" }),
    });
    expect(shopOk.status).toBe(200);
    expect(shopOk.body.shop.verifiedStatus).toBe("verified");
  });

  it("returns 503 DATABASE_UNAVAILABLE in production mode without MONGODB_URI (no mock fallback)", async () => {
    const prevProd = config.isProduction;
    const prevUri = config.mongodbUri;
    try {
      config.isProduction = true;
      config.mongodbUri = "";
      const res = await request("/api/vehicles");
      expect(res.status).toBe(503);
      expect(res.body.error.code).toBe("DATABASE_UNAVAILABLE");
    } finally {
      config.isProduction = prevProd;
      config.mongodbUri = prevUri;
    }
  });

  it("blocks /api/auth/otp/send with 503 OTP_PROVIDER_UNCONFIGURED in production without SMS webhook", async () => {
    const prevProd = config.isProduction;
    const prevSms = config.smsWebhookUrl;
    const prevDevOtp = config.allowDevOtpPreview;
    try {
      config.isProduction = true;
      config.smsWebhookUrl = "";
      config.allowDevOtpPreview = false;
      const res = await request("/api/auth/otp/send", {
        method: "POST",
        body: JSON.stringify({
          name: "Prod Tester",
          email: "prod.tester@ridehub.in",
          phone: "9193650251",
        }),
      });
      expect(res.status).toBe(503);
      expect(res.body.error.code).toBe("OTP_PROVIDER_UNCONFIGURED");
      expect(res.body.devOtpPreview).toBeUndefined();
    } finally {
      config.isProduction = prevProd;
      config.smsWebhookUrl = prevSms;
      config.allowDevOtpPreview = prevDevOtp;
    }
  });
});
