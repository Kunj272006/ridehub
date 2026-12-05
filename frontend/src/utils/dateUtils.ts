import { DeliveryZone } from "../types";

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

export const TIME_SLOTS = [
  "12:00 AM",
  "01:00 AM",
  "02:00 AM",
  "03:00 AM",
  "04:00 AM",
  "05:00 AM",
  "06:00 AM",
  "07:00 AM",
  "08:00 AM",
  "09:00 AM",
  "10:00 AM",
  "11:00 AM",
  "12:00 PM",
  "01:00 PM",
  "02:00 PM",
  "03:00 PM",
  "04:00 PM",
  "05:00 PM",
  "06:00 PM",
  "07:00 PM",
  "08:00 PM",
  "09:00 PM",
  "10:00 PM",
  "11:00 PM",
];

// Explicit IST (+05:30) formatting so date arithmetic never drifts across UTC boundaries
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

export function formatIstDateInput(isoString: string): string {
  const ms = new Date(isoString).getTime();
  if (Number.isNaN(ms)) return "";
  const ist = new Date(ms + IST_OFFSET_MS);
  const y = ist.getUTCFullYear();
  const m = String(ist.getUTCMonth() + 1).padStart(2, "0");
  const d = String(ist.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatIstTime24(isoString: string): string {
  const ms = new Date(isoString).getTime();
  if (Number.isNaN(ms)) return "10:00";
  const ist = new Date(ms + IST_OFFSET_MS);
  const hh = String(ist.getUTCHours()).padStart(2, "0");
  const mm = String(ist.getUTCMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export function formatIstSlotLabel(isoString: string): string {
  const ms = new Date(isoString).getTime();
  if (Number.isNaN(ms)) return "10:00 AM";
  const ist = new Date(ms + IST_OFFSET_MS);
  let h = ist.getUTCHours();
  const m = ist.getUTCMinutes();
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12;
  if (h === 0) h = 12;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")} ${ampm}`;
}

export function slotLabelTo24Hour(slot: string): { hour: number; minute: number } | null {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(slot.trim());
  if (match) {
    let hour = parseInt(match[1], 10);
    const minute = parseInt(match[2], 10);
    const mer = match[3].toUpperCase();
    if (hour < 1 || hour > 12 || minute < 0 || minute > 59) return null;
    if (mer === "AM" && hour === 12) hour = 0;
    else if (mer === "PM" && hour !== 12) hour += 12;
    return { hour, minute };
  }
  const match24 = /^(\d{2}):(\d{2})$/.exec(slot.trim());
  if (match24) {
    const hour = parseInt(match24[1], 10);
    const minute = parseInt(match24[2], 10);
    if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
    return { hour, minute };
  }
  return null;
}

export function combineIstDateAndTimeToIso(dateStr: string, timeStr: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test((dateStr || "").trim())) return null;
  const parsedTime = slotLabelTo24Hour(timeStr);
  if (!parsedTime) return null;

  const [y, m, d] = dateStr.split("-").map((n) => parseInt(n, 10));
  const checkDate = new Date(Date.UTC(y, m - 1, d, parsedTime.hour, parsedTime.minute, 0));
  if (checkDate.getUTCFullYear() !== y || checkDate.getUTCMonth() !== m - 1 || checkDate.getUTCDate() !== d) {
    return null; // Reject invalid calendar dates like Feb 30
  }

  const utcMs = Date.UTC(y, m - 1, d, parsedTime.hour, parsedTime.minute, 0) - IST_OFFSET_MS;
  return new Date(utcMs).toISOString();
}

export function addHoursToIso(pickupIso: string, hours: number): string {
  const baseMs = new Date(pickupIso).getTime();
  if (Number.isNaN(baseMs)) return "";
  return new Date(baseMs + hours * 60 * 60 * 1000).toISOString();
}

export function getDefaultSchedule(nowMs: number = Date.now()): {
  pickupAt: string;
  returnAt: string;
  durationHours: number;
} {
  // Snap to whole IST hour (+1h buffer) so schedule always maps cleanly to :00 IST slots
  const nextIstHourMs =
    Math.ceil((nowMs + IST_OFFSET_MS) / (60 * 60 * 1000)) * (60 * 60 * 1000) +
    60 * 60 * 1000 -
    IST_OFFSET_MS;
  const pickupAt = new Date(nextIstHourMs).toISOString();
  const returnAt = addHoursToIso(pickupAt, 24);
  return { pickupAt, returnAt, durationHours: 24 };
}

export function validateScheduleRange(
  pickupAt: string,
  returnAt: string,
  nowMs: number = Date.now()
): { valid: boolean; durationHours: number; error?: string } {
  if (!pickupAt || !returnAt) {
    return { valid: false, durationHours: 0, error: "Pick-up and drop-off date & time are required." };
  }
  const pMs = new Date(pickupAt).getTime();
  const rMs = new Date(returnAt).getTime();
  if (Number.isNaN(pMs) || Number.isNaN(rMs)) {
    return { valid: false, durationHours: 0, error: "Please enter valid pick-up and drop-off dates." };
  }
  if (pMs < nowMs - 5 * 60 * 1000) {
    return { valid: false, durationHours: 0, error: "Pick-up time cannot be in the past." };
  }
  if (rMs <= pMs) {
    return { valid: false, durationHours: 0, error: "Return time must be later than pick-up time." };
  }
  const hours = Math.ceil((rMs - pMs) / (60 * 60 * 1000));
  if (hours < 1) {
    return { valid: false, durationHours: 0, error: "Minimum rental duration is 1 hour." };
  }
  return { valid: true, durationHours: hours };
}

export function formatDisplayDateTime(isoStr: string): string {
  if (!isoStr) return "Invalid date";
  const ms = new Date(isoStr).getTime();
  if (Number.isNaN(ms)) return "Invalid date";
  return new Date(ms).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDurationLabel(durationHours: number): string {
  if (durationHours <= 0) return "0 Hours";
  if (durationHours < 24) return `${durationHours} ${durationHours === 1 ? "Hour" : "Hours"}`;
  const days = Math.floor(durationHours / 24);
  const rem = durationHours % 24;
  const dayStr = `${days} ${days === 1 ? "Day" : "Days"}`;
  return rem > 0 ? `${dayStr} ${rem}h` : `${dayStr} (${durationHours}h)`;
}

export function calculateClientPricing(params: {
  durationHours: number;
  pricePerHour: number;
  pricePerDay: number;
  deposit: number;
  delivery: boolean;
  deliveryZoneId?: string;
  requestedPoints?: number;
  availablePoints?: number;
}) {
  const safeHours = Math.max(1, Math.ceil(params.durationHours));
  const fullDays = Math.floor(safeHours / 24);
  const remainderHours = safeHours % 24;
  const uncappedRemainder = remainderHours * params.pricePerHour;
  const dailyCapApplied = remainderHours > 0 && uncappedRemainder > params.pricePerDay;
  const remainderCost = remainderHours > 0 ? Math.min(uncappedRemainder, params.pricePerDay) : 0;
  const baseAmount = fullDays * params.pricePerDay + remainderCost;

  const zone = params.delivery
    ? DELIVERY_ZONES.find((z) => z.id === params.deliveryZoneId) || DELIVERY_ZONES[0]
    : null;
  const deliveryFee = zone ? zone.surcharge : 0;
  const platformFee = PLATFORM_OPERATIONAL_FEE;
  const taxes = 0;

  const maxAllowedDiscount = Math.floor(baseAmount * 0.2);
  const discountPointsUsed = Math.min(
    Math.max(0, Math.floor(params.requestedPoints || 0)),
    Math.max(0, Math.floor(params.availablePoints || 0)),
    maxAllowedDiscount
  );

  const total = Math.max(0, baseAmount + deliveryFee + platformFee + taxes + params.deposit - discountPointsUsed);

  return {
    durationHours: safeHours,
    fullDays,
    remainderHours,
    baseAmount,
    dailyCapApplied,
    deliveryFee,
    platformFee,
    taxes,
    deposit: params.deposit,
    discountPointsUsed,
    discountAmount: discountPointsUsed,
    total,
  };
}

export function isValidIndianPhone(rawPhone: string): boolean {
  const trimmed = (rawPhone || "").trim();
  if (!trimmed || /[a-zA-Z]/.test(trimmed) || !/^\+?[\d\s\-()]+$/.test(trimmed)) return false;
  let digits = trimmed.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits);
}

export function isValidUpiVpa(vpa: string): boolean {
  return /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9]{2,32}$/.test((vpa || "").trim());
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
