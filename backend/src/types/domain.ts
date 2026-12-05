export type VehicleType = "scooty" | "bike" | "car";

export type Role = "customer" | "partner" | "admin";

export type DocStatus = "Not Uploaded" | "Under Review" | "Verified" | "Rejected";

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

export interface UserRecord {
  id: string;
  role: Role;
  name: string;
  email: string;
  phone: string; // Display format "+91 XXXXX XXXXX"
  phoneNormalized: string; // "+91XXXXXXXXXX"
  docsStatus: DocStatus;
  points: number;
  avatarUrl?: string;
  drivingLicenceRef?: string;
  nationalIdRef?: string;
  kycSubmittedAt?: string;
  kycReviewedAt?: string;
  kycRejectionReason?: string;
  kycBonusClaimed?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TrustScore {
  overall: number;
  honesty: number;
  condition: number;
  punctuality: number;
  communication: number;
  reviewCount: number;
}

export interface ShopPlan {
  name: "Monthly" | "6 months" | "Yearly";
  price: number;
  trialEndsAt: string;
  isActive: boolean;
}

export interface ShopReview {
  id: string;
  author: string;
  rating: number;
  comment: string;
  date: string;
}

export interface ShopRecord {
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
  isHubX: boolean;
  verifiedStatus: "verified" | "pending" | "suspended";
  autoAcceptBookings: boolean;
  trust: TrustScore;
  plan?: ShopPlan;
  images: string[];
  features: string[];
  reviews: ShopReview[];
  createdAt: string;
}

export interface VehicleRecord {
  id: string;
  shopId: string;
  type: VehicleType;
  model: string;
  brand: string;
  year: number;
  regNumber: string;
  fuel: string;
  mileage: string;
  transmission: string;
  condition: "Mint" | "Good" | "Fair";
  damageNotes: string;
  accessories: string[];
  images: string[];
  walkaroundSections: Array<{
    key: "exterior" | "odometer" | "tyres" | "engine";
    label: string;
    imageUrl: string;
    notes: string;
    status: string;
  }>;
  pricePerHour: number;
  pricePerDay: number;
  deposit: number;
  available: boolean;
  maintenanceMode: boolean;
  dynamicPriceTag?: string;
  rating: number;
  totalTrips: number;
  createdAt: string;
}

export interface BookingRecord {
  id: string;
  vehicleId: string;
  shopId: string;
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
  dailyCapApplied: boolean;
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
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  idempotencyKey: string;
  bookingId: string;
  customerId: string;
  amount: number;
  depositAmount: number;
  method: PaymentMethod;
  vpaMasked?: string;
  status: PaymentStatus;
  providerReference: string;
  failureReason?: string;
  createdAt: string;
  verifiedAt?: string;
}

export interface CouponRecord {
  id: string;
  userId: string;
  hotel: string;
  hotelLogo: string;
  discountText: string;
  code: string;
  minBookingValue: number;
  status: "active" | "used" | "expired";
  expiresAt: string;
  unlockedByRideId: string;
}

export interface OtpChallengeRecord {
  id: string;
  phoneNormalized: string;
  email: string;
  name: string;
  otpHash: string;
  expiresAt: number;
  resendAvailableAt: number;
  attempts: number;
  consumed: boolean;
  createdAt: number;
}

export interface SessionRecord {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: number;
  revoked: boolean;
  createdAt: number;
}

export interface DeliveryZone {
  id: "local" | "coastal" | "extended" | "airport";
  name: string;
  distanceRange: string;
  surcharge: number;
  popularSpots: string;
}
