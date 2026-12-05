import { describe, it, expect } from "vitest";
import {
  DELIVERY_ZONES,
  PLATFORM_OPERATIONAL_FEE,
  addHoursToIso,
  calculateClientPricing,
  combineIstDateAndTimeToIso,
  formatIstDateInput,
  formatIstSlotLabel,
  isValidIndianPhone,
  isValidUpiVpa,
  pluralize,
  validateScheduleRange,
} from "../utils/dateUtils";

describe("Frontend Date, Duration, Phone, UPI & Pricing Utilities", () => {
  it("preserves IST date arithmetic across midnight without UTC off-by-one drift", () => {
    // 2026-12-31 23:00 IST -> 4 hours -> 2027-01-01 03:00 IST
    const pickupIso = combineIstDateAndTimeToIso("2026-12-31", "11:00 PM");
    expect(pickupIso).not.toBeNull();
    const returnIso = addHoursToIso(pickupIso!, 4);

    expect(formatIstDateInput(pickupIso!)).toBe("2026-12-31");
    expect(formatIstSlotLabel(pickupIso!)).toBe("11:00 PM");
    expect(formatIstDateInput(returnIso)).toBe("2027-01-01");
    expect(formatIstSlotLabel(returnIso)).toBe("03:00 AM");
    expect(new Date(returnIso).getTime() - new Date(pickupIso!).getTime()).toBe(4 * 3600 * 1000);
  });

  it("validates 4h, 12h, 24h, 3d quick durations and rejects invalid/past schedules", () => {
    const fixedNow = new Date("2026-12-10T09:00:00+05:30").getTime();
    const validPickup = combineIstDateAndTimeToIso("2026-12-10", "10:00 AM")!;

    for (const h of [4, 12, 24, 72]) {
      const ret = addHoursToIso(validPickup, h);
      const check = validateScheduleRange(validPickup, ret, fixedNow);
      expect(check.valid).toBe(true);
      expect(check.durationHours).toBe(h);
    }

    const earlier = addHoursToIso(validPickup, -2);
    expect(validateScheduleRange(validPickup, earlier, fixedNow).valid).toBe(false);
    expect(validateScheduleRange("2020-01-01T10:00:00+05:30", validPickup, fixedNow).valid).toBe(false);
    expect(combineIstDateAndTimeToIso("2026-02-30", "10:00 AM")).toBeNull();
  });

  it("caps hourly rental at daily rate and matches unified backend delivery zones & ₹30 fee", () => {
    expect(PLATFORM_OPERATIONAL_FEE).toBe(30);
    expect(DELIVERY_ZONES.map((z) => z.surcharge)).toEqual([99, 179, 290, 449]);

    const twelveHour = calculateClientPricing({
      durationHours: 12,
      pricePerHour: 99,
      pricePerDay: 799,
      deposit: 1500,
      delivery: true,
      deliveryZoneId: "coastal",
    });
    expect(twelveHour.baseAmount).toBe(799);
    expect(twelveHour.dailyCapApplied).toBe(true);
    expect(twelveHour.deliveryFee).toBe(179);
    expect(twelveHour.platformFee).toBe(30);
    expect(twelveHour.total).toBe(799 + 179 + 30 + 1500);
  });

  it("validates Indian mobile numbers, UPI VPAs, and grammatically pluralizes units", () => {
    expect(isValidIndianPhone("abcdefghij")).toBe(false);
    expect(isValidIndianPhone("1234567890")).toBe(false);
    expect(isValidIndianPhone("+91 98765 43210")).toBe(true);
    expect(isValidIndianPhone("9876543210")).toBe(true);

    expect(isValidUpiVpa("invalid-vpa")).toBe(false);
    expect(isValidUpiVpa("rider.name@okicici")).toBe(true);

    expect(pluralize(1, "unit")).toBe("1 unit");
    expect(pluralize(2, "unit")).toBe("2 units");
  });
});
