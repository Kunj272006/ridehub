export type VehicleType = "scooty" | "bike" | "car";

export type Role = "customer" | "partner" | "admin";

export type DocStatus = "Not Uploaded" | "Under Review" | "Verified" | "Rejected";

export interface User {
  id: string;
  role: Role;
  name: string;
  email: string;
  phone: string;
  docsStatus: DocStatus;
  points: number;
  avatarUrl?: string;
  kycSubmittedAt?: string;
  kycReviewedAt?: string;
  kycRejectionReason?: string;
  kycBonusClaimed?: boolean;
  hasDrivingLicence?: boolean;
  hasNationalId?: boolean;
}

export interface TrustScore {
  overall: number;
  honesty: number;
  condition: number;
  punctuality: number;
  communication: number;
  reviewCount: number;
}

export type SubscriptionPlanName = "Monthly" | "6 months" | "Yearly";

export interface ShopPlan {
  name: SubscriptionPlanName;
  price: number;
  trialEndsAt: string;
  isActive: boolean;
}

export interface Shop {
  id: string;
  ownerId: string;
  name: string;
  tagline: string;
  city: string;
  area: string;
  locality: string;
  address: string;
  lat: number;
  lng: number;
  distanceKm?: number | null;
  isHubX: boolean;
  verifiedStatus?: "verified" | "pending" | "suspended";
  autoAcceptBookings?: boolean;
  trust: TrustScore;
  plan?: ShopPlan;
  images: string[];
  features: string[];
  reviews: { id?: string; author: string; rating: number; comment: string; date: string }[];
  vehicleCount?: number;
  availableCount?: number;
}

export interface WalkaroundSection {
  key: "exterior" | "odometer" | "tyres" | "engine";
  label: string;
  imageUrl: string;
  notes: string;
  status: string;
}

export interface Vehicle {
  id: string;
  shopId: string;
  shopName?: string;
  shopCity?: string;
  shopArea?: string;
  shopAddress?: string;
  shopIsHubX?: boolean;
  shopTrustOverall?: number;
  distanceKm?: number | null;
  isBookable?: boolean;
  hasActiveOverlap?: boolean;
  type: VehicleType;
  model: string;
  brand: string;
  year: number;
  regNumber?: string;
  fuel: string;
  mileage: string;
  transmission: string;
  condition: "Mint" | "Good" | "Fair";
  damageNotes: string;
  accessories: string[];
  images: string[];
  walkaroundSections?: WalkaroundSection[];
  pricePerHour: number;
  pricePerDay: number;
  deposit: number;
  available: boolean;
  maintenanceMode?: boolean;
  dynamicPriceTag?: string;
  rating: number;
  totalTrips: number;
}

export type BookingStatus =
  | "draft"
  | "pending_verification"
  | "pending_partner_acceptance"
  | "confirmed"
  | "active"
  | "completed"
  | "cancelled"
  | "rejected"
  | "expired";

export type PaymentMethod = "upi_vpa" | "upi_qr" | "upi_intent";
export type PaymentStatus = "pending" | "processing" | "succeeded" | "failed" | "timeout";

export interface Booking {
  id: string;
  vehicleId: string;
  vehicle?: Vehicle | null;
  vehicleModel?: string;
  shopId: string;
  shop?: Shop | null;
  customerId: string;
  customerName: string;
  customerPhone: string;
  bookedAt: string;
  pickupAt: string;
  returnAt: string;
  durationHours: number;
  delivery: boolean;
  deliveryZoneId?: string;
  deliveryAddress?: string;
  baseAmount: number;
  dailyCapApplied?: boolean;
  deliveryFee: number;
  platformFee: number;
  taxes: number;
  deposit: number;
  discountPointsUsed: number;
  discountAmount: number;
  total: number;
  status: BookingStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentId?: string;
  agreementSigned: boolean;
  gpsConsentSigned: boolean;
  isExtended?: boolean;
  extendedMinutes?: number;
  refundAmount?: number;
  refundPercentage?: number;
  rejectionReason?: string;
  ratingGiven?: number;
  reviewGiven?: string;
}

export interface Coupon {
  id: string;
  userId?: string;
  hotel: string;
  hotelLogo?: string;
  discountText: string;
  code: string;
  minBookingValue: number;
  status: "active" | "used" | "expired";
  expiresAt: string;
  unlockedByRideId: string;
}

export interface SearchState {
  vehicleType: string;
  location: string;
  lat?: number;
  lng?: number;
  pickupAt: string; // ISO string
  returnAt: string; // ISO string
  durationHours: number;
  searchQuery: string;
}

export interface DeliveryZone {
  id: "local" | "coastal" | "extended" | "airport";
  name: string;
  distanceRange: string;
  surcharge: number;
  popularSpots: string;
}
