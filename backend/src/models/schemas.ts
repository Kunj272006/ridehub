import mongoose, { Schema, Model } from "mongoose";
import {
  UserRecord,
  OtpChallengeRecord,
  SessionRecord,
  ShopRecord,
  VehicleRecord,
  BookingRecord,
  PaymentRecord,
  CouponRecord,
} from "../types/domain.js";
import { InspectionRecord } from "../types/ai.js";

const userSchema = new Schema<UserRecord>(
  {
    id: { type: String, required: true, unique: true, index: true },
    role: { type: String, enum: ["customer", "partner", "admin"], required: true, default: "customer" },
    name: { type: String, required: true },
    email: { type: String, required: true, lowercase: true, index: true },
    phone: { type: String, required: true },
    phoneNormalized: { type: String, required: true, unique: true, index: true },
    docsStatus: {
      type: String,
      enum: ["Not Uploaded", "Under Review", "Verified", "Rejected"],
      default: "Not Uploaded",
    },
    points: { type: Number, default: 0, min: 0 },
    avatarUrl: String,
    drivingLicenceRef: String,
    nationalIdRef: String,
    kycSubmittedAt: String,
    kycReviewedAt: String,
    kycRejectionReason: String,
    kycBonusClaimed: { type: Boolean, default: false },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false }
);

const otpChallengeSchema = new Schema<OtpChallengeRecord>(
  {
    id: { type: String, required: true, unique: true },
    phoneNormalized: { type: String, required: true, index: true },
    email: { type: String, required: true },
    name: { type: String, required: true },
    otpHash: { type: String, required: true },
    expiresAt: { type: Number, required: true },
    resendAvailableAt: { type: Number, required: true },
    attempts: { type: Number, default: 0 },
    consumed: { type: Boolean, default: false },
    createdAt: { type: Number, required: true },
  },
  { versionKey: false }
);

const sessionSchema = new Schema<SessionRecord>(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    tokenHash: { type: String, required: true, unique: true, index: true },
    expiresAt: { type: Number, required: true },
    revoked: { type: Boolean, default: false },
    createdAt: { type: Number, required: true },
  },
  { versionKey: false }
);

const shopSchema = new Schema<ShopRecord>(
  {
    id: { type: String, required: true, unique: true, index: true },
    ownerId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    tagline: { type: String, required: true },
    city: { type: String, required: true, index: true },
    area: { type: String, required: true },
    locality: { type: String, required: true },
    address: { type: String, required: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    isHubX: { type: Boolean, default: false },
    verifiedStatus: { type: String, enum: ["verified", "pending", "suspended"], default: "verified" },
    autoAcceptBookings: { type: Boolean, default: false },
    trust: {
      overall: Number,
      honesty: Number,
      condition: Number,
      punctuality: Number,
      communication: Number,
      reviewCount: Number,
    },
    plan: {
      name: String,
      price: Number,
      trialEndsAt: String,
      isActive: Boolean,
    },
    images: [String],
    features: [String],
    reviews: [
      {
        id: String,
        author: String,
        rating: Number,
        comment: String,
        date: String,
      },
    ],
    createdAt: { type: String, required: true },
  },
  { versionKey: false }
);

const vehicleSchema = new Schema<VehicleRecord>(
  {
    id: { type: String, required: true, unique: true, index: true },
    shopId: { type: String, required: true, index: true },
    type: { type: String, enum: ["scooty", "bike", "car"], required: true, index: true },
    model: { type: String, required: true },
    brand: { type: String, required: true },
    year: { type: Number, required: true },
    regNumber: { type: String, required: true },
    fuel: { type: String, required: true },
    mileage: { type: String, required: true },
    transmission: { type: String, required: true },
    condition: { type: String, enum: ["Mint", "Good", "Fair"], default: "Mint" },
    damageNotes: { type: String, default: "" },
    accessories: [String],
    images: [String],
    walkaroundSections: [
      {
        key: String,
        label: String,
        imageUrl: String,
        notes: String,
        status: String,
      },
    ],
    pricePerHour: { type: Number, required: true, min: 1 },
    pricePerDay: { type: Number, required: true, min: 1 },
    deposit: { type: Number, required: true, min: 0 },
    available: { type: Boolean, default: true },
    maintenanceMode: { type: Boolean, default: false },
    dynamicPriceTag: String,
    rating: { type: Number, default: 0 },
    totalTrips: { type: Number, default: 0 },
    createdAt: { type: String, required: true },
  },
  { versionKey: false }
);

const bookingSchema = new Schema<BookingRecord>(
  {
    id: { type: String, required: true, unique: true, index: true },
    vehicleId: { type: String, required: true, index: true },
    shopId: { type: String, required: true, index: true },
    customerId: { type: String, required: true, index: true },
    customerName: { type: String, required: true },
    customerPhone: { type: String, required: true },
    bookedAt: { type: String, required: true },
    pickupAt: { type: String, required: true },
    returnAt: { type: String, required: true },
    durationHours: { type: Number, required: true },
    delivery: { type: Boolean, default: false },
    deliveryZoneId: String,
    deliveryAddress: String,
    baseAmount: { type: Number, required: true },
    dailyCapApplied: { type: Boolean, default: false },
    deliveryFee: { type: Number, default: 0 },
    platformFee: { type: Number, required: true },
    taxes: { type: Number, default: 0 },
    deposit: { type: Number, required: true },
    discountPointsUsed: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 },
    total: { type: Number, required: true },
    status: {
      type: String,
      enum: [
        "draft",
        "pending_verification",
        "pending_partner_acceptance",
        "confirmed",
        "active",
        "completed",
        "cancelled",
        "rejected",
        "expired",
      ],
      required: true,
      index: true,
    },
    paymentMethod: { type: String, enum: ["upi_vpa", "upi_qr", "upi_intent"], required: true },
    paymentStatus: {
      type: String,
      enum: ["pending", "processing", "succeeded", "failed", "timeout"],
      required: true,
    },
    paymentId: String,
    agreementSigned: { type: Boolean, required: true },
    gpsConsentSigned: { type: Boolean, required: true },
    isExtended: Boolean,
    extendedMinutes: Number,
    refundAmount: Number,
    refundPercentage: Number,
    rejectionReason: String,
    ratingGiven: Number,
    reviewGiven: String,
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false }
);
bookingSchema.index({ vehicleId: 1, status: 1, pickupAt: 1, returnAt: 1 });

const paymentSchema = new Schema<PaymentRecord>(
  {
    id: { type: String, required: true, unique: true, index: true },
    idempotencyKey: { type: String, required: true, unique: true, index: true },
    bookingId: { type: String, required: true, index: true },
    customerId: { type: String, required: true, index: true },
    amount: { type: Number, required: true },
    depositAmount: { type: Number, required: true },
    method: { type: String, enum: ["upi_vpa", "upi_qr", "upi_intent"], required: true },
    vpaMasked: String,
    status: {
      type: String,
      enum: ["pending", "processing", "succeeded", "failed", "timeout"],
      required: true,
    },
    providerReference: { type: String, required: true },
    failureReason: String,
    createdAt: { type: String, required: true },
    verifiedAt: String,
  },
  { versionKey: false }
);

const couponSchema = new Schema<CouponRecord>(
  {
    id: { type: String, required: true, unique: true },
    userId: { type: String, required: true, index: true },
    hotel: { type: String, required: true },
    hotelLogo: { type: String, required: true },
    discountText: { type: String, required: true },
    code: { type: String, required: true },
    minBookingValue: { type: Number, required: true },
    status: { type: String, enum: ["active", "used", "expired"], default: "active" },
    expiresAt: { type: String, required: true },
    unlockedByRideId: { type: String, required: true },
  },
  { versionKey: false }
);

const damageFindingSchema = new Schema(
  {
    id: { type: String, required: true },
    type: { type: String, required: true },
    severity: { type: String, required: true },
    location: { type: String, required: true },
    description: { type: String, required: true },
    confidence: { type: Number, required: true },
    box: { type: [Number], required: true },
  },
  { _id: false, versionKey: false }
);

const inspectionSchema = new Schema<InspectionRecord>(
  {
    bookingId: { type: String, required: true, unique: true, index: true },
    pickupFindings: { type: [damageFindingSchema], default: [] },
    returnFindings: { type: [damageFindingSchema], default: undefined },
    newFindings: { type: [damageFindingSchema], default: undefined },
    verdict: String,
    indicativeRepairRangeInr: {
      min: Number,
      max: Number,
    },
    shopkeeperDeductionProposal: Number,
    shopkeeperNotes: String,
    customerDisputed: Boolean,
    customerDisputeComment: String,
    status: { type: String, required: true },
    pickupSignedAt: String,
    resolvedAt: String,
  },
  { versionKey: false }
);

function getOrCreateModel<T>(name: string, schema: Schema<T>): Model<T> {
  return (mongoose.models[name] as Model<T>) || mongoose.model<T>(name, schema);
}

export const UserModel = getOrCreateModel<UserRecord>("User", userSchema);
export const OtpChallengeModel = getOrCreateModel<OtpChallengeRecord>("OtpChallenge", otpChallengeSchema);
export const SessionModel = getOrCreateModel<SessionRecord>("Session", sessionSchema);
export const ShopModel = getOrCreateModel<ShopRecord>("Shop", shopSchema);
export const VehicleModel = getOrCreateModel<VehicleRecord>("Vehicle", vehicleSchema);
export const BookingModel = getOrCreateModel<BookingRecord>("Booking", bookingSchema);
export const PaymentModel = getOrCreateModel<PaymentRecord>("Payment", paymentSchema);
export const CouponModel = getOrCreateModel<CouponRecord>("Coupon", couponSchema);
export const InspectionModel = getOrCreateModel<InspectionRecord>("Inspection", inspectionSchema);
