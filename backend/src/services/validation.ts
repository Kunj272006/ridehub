import { DeliveryZone } from "../types/domain.js";

export const PLATFORM_OPERATIONAL_FEE = 30;

export const DELIVERY_ZONES: DeliveryZone[] = [
  {
    id: "local",
    name: "Local Hub Vicinity",
    distanceRange: "Within 3 km of garage",
    surcharge: 99,
    popularSpots: "Panaji Central, Miramar, City Hotels",
  },
  {
    id: "coastal",
    name: "Coastal Beach Belt",
    distanceRange: "3 - 10 km from garage",
    surcharge: 179,
    popularSpots: "Calangute, Candolim, Baga, Anjuna",
  },
  {
    id: "extended",
    name: "Extended North/South",
    distanceRange: "10 - 25 km from garage",
    surcharge: 290,
    popularSpots: "Arambol, Morjim, Mandrem, Margao",
  },
  {
    id: "airport",
    name: "Airport & Transit Gateway",
    distanceRange: "25+ km from garage",
    surcharge: 449,
    popularSpots: "Dabolim (GOI), Mopa (GOX) Terminal",
  },
];

export interface NormalizedPhoneResult {
  valid: boolean;
  digits: string;
  e164: string;
  display: string;
  error?: string;
}

/**
 * Validates and normalizes Indian 10-digit mobile numbers.
 * Accepts optional +91 / 91 / 0 prefix and whitespace/dashes,
 * strictly rejecting alphabetic or malformed numbers.
 */
export function normalizeIndianPhone(rawPhone: string): NormalizedPhoneResult {
  const trimmed = (rawPhone || "").trim();
  if (!trimmed) {
    return { valid: false, digits: "", e164: "", display: "", error: "Indian mobile number is required." };
  }

  // Reject any alphabetic characters explicitly
  if (/[a-zA-Z]/.test(trimmed)) {
    return {
      valid: false,
      digits: "",
      e164: "",
      display: "",
      error: "Mobile number cannot contain letters. Enter a valid 10-digit Indian number.",
    };
  }

  // Allow only digits, spaces, dashes, parentheses, and leading +
  if (!/^\+?[\d\s\-()]+$/.test(trimmed)) {
    return {
      valid: false,
      digits: "",
      e164: "",
      display: "",
      error: "Mobile number contains invalid characters.",
    };
  }

  let digits = trimmed.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith("0")) {
    digits = digits.slice(1);
  }

  if (!/^[6-9]\d{9}$/.test(digits)) {
    return {
      valid: false,
      digits: "",
      e164: "",
      display: "",
      error: "Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.",
    };
  }

  return {
    valid: true,
    digits,
    e164: `+91${digits}`,
    display: `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`,
  };
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((email || "").trim());
}

export function isValidUpiVpa(vpa: string): boolean {
  const cleaned = (vpa || "").trim();
  return /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9]{2,32}$/.test(cleaned);
}

export function maskUpiVpa(vpa: string): string {
  const [handle, bank] = vpa.trim().split("@");
  if (!handle || !bank) return "masked@upi";
  const prefix = handle.slice(0, Math.min(3, handle.length));
  return `${prefix}***@${bank}`;
}

export interface ScheduleValidationResult {
  valid: boolean;
  pickupMs: number;
  returnMs: number;
  durationHours: number;
  error?: string;
}

export function validateSchedule(
  pickupAtIso: string,
  returnAtIso: string,
  nowMs: number = Date.now(),
  allowPastPickup: boolean = false
): ScheduleValidationResult {
  if (!pickupAtIso || !returnAtIso) {
    return { valid: false, pickupMs: 0, returnMs: 0, durationHours: 0, error: "Pickup and return date/time are required." };
  }

  const pickupMs = new Date(pickupAtIso).getTime();
  const returnMs = new Date(returnAtIso).getTime();

  if (Number.isNaN(pickupMs) || Number.isNaN(returnMs)) {
    return { valid: false, pickupMs: 0, returnMs: 0, durationHours: 0, error: "Invalid pickup or return date/time format." };
  }

  // Allow 5 minute clock skew tolerance on pickupAt
  if (!allowPastPickup && pickupMs < nowMs - 5 * 60 * 1000) {
    return { valid: false, pickupMs, returnMs, durationHours: 0, error: "Pickup date/time cannot be in the past." };
  }

  if (returnMs <= pickupMs) {
    return { valid: false, pickupMs, returnMs, durationHours: 0, error: "Return time must be strictly after pickup time." };
  }

  const diffMs = returnMs - pickupMs;
  const durationHours = Math.ceil(diffMs / (60 * 60 * 1000));
  if (durationHours < 1) {
    return { valid: false, pickupMs, returnMs, durationHours: 0, error: "Minimum rental duration is 1 hour." };
  }

  return { valid: true, pickupMs, returnMs, durationHours };
}

export interface PriceBreakdown {
  durationHours: number;
  fullDays: number;
  remainderHours: number;
  baseAmount: number;
  dailyCapApplied: boolean;
  deliveryFee: number;
  platformFee: number;
  taxes: number;
  deposit: number;
  discountPointsUsed: number;
  discountAmount: number;
  total: number;
}

export function calculateRentalPricing(params: {
  durationHours: number;
  pricePerHour: number;
  pricePerDay: number;
  deposit: number;
  delivery: boolean;
  deliveryZoneId?: string;
  requestedPoints?: number;
  availablePoints?: number;
}): PriceBreakdown {
  const safeHours = Math.max(1, Math.ceil(params.durationHours));
  const fullDays = Math.floor(safeHours / 24);
  const remainderHours = safeHours % 24;

  const uncappedRemainder = remainderHours * params.pricePerHour;
  const remainderCapApplied = remainderHours > 0 && uncappedRemainder > params.pricePerDay;
  const remainderCost = remainderHours > 0 ? Math.min(uncappedRemainder, params.pricePerDay) : 0;

  const baseAmount = fullDays * params.pricePerDay + remainderCost;
  const zone = params.delivery
    ? DELIVERY_ZONES.find((z) => z.id === params.deliveryZoneId) || DELIVERY_ZONES[0]
    : null;
  const deliveryFee = zone ? zone.surcharge : 0;
  const platformFee = PLATFORM_OPERATIONAL_FEE;
  const taxes = 0; // Currently GST-inclusive display

  const maxAllowedDiscount = Math.floor(baseAmount * 0.2);
  const usablePoints = Math.min(
    Math.max(0, Math.floor(params.requestedPoints || 0)),
    Math.max(0, Math.floor(params.availablePoints || 0)),
    maxAllowedDiscount
  );

  const total = Math.max(0, baseAmount + deliveryFee + platformFee + taxes + params.deposit - usablePoints);

  return {
    durationHours: safeHours,
    fullDays,
    remainderHours,
    baseAmount,
    dailyCapApplied: remainderCapApplied,
    deliveryFee,
    platformFee,
    taxes,
    deposit: params.deposit,
    discountPointsUsed: usablePoints,
    discountAmount: usablePoints,
    total,
  };
}

export function calculateCancellationRefund(
  bookedAtIso: string,
  pickupAtIso: string,
  totalAmount: number,
  depositAmount: number,
  nowMs: number = Date.now()
) {
  const bookedAt = new Date(bookedAtIso).getTime();
  const pickupAt = new Date(pickupAtIso).getTime();
  const totalLead = Math.max(pickupAt - bookedAt, 1);
  const elapsed = Math.max(0, nowMs - bookedAt);
  const elapsedRatio = Math.min(Math.max(elapsed / totalLead, 0), 1);

  let refundPercent = 0;
  if (elapsedRatio <= 0.25) refundPercent = 100;
  else if (elapsedRatio <= 0.5) refundPercent = 50;

  const rentalPaid = Math.max(0, totalAmount - depositAmount);
  const rentalRefund = Math.round(rentalPaid * (refundPercent / 100));
  const totalRefund = rentalRefund + depositAmount;

  return { elapsedRatio, refundPercent, rentalRefund, depositRefund: depositAmount, totalRefund };
}

export function calculateHaversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number | null {
  if ([lat1, lng1, lat2, lng2].some((v) => typeof v !== "number" || Number.isNaN(v))) {
    return null;
  }
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function schedulesOverlap(aStartIso: string, aEndIso: string, bStartIso: string, bEndIso: string): boolean {
  const aStart = new Date(aStartIso).getTime();
  const aEnd = new Date(aEndIso).getTime();
  const bStart = new Date(bStartIso).getTime();
  const bEnd = new Date(bEndIso).getTime();
  if ([aStart, aEnd, bStart, bEnd].some(Number.isNaN)) return false;
  return aStart < bEnd && aEnd > bStart;
}
