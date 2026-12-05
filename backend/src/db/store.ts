import mongoose from "mongoose";
import pino from "pino";
import { config } from "../config.js";
import {
  UserRecord,
  OtpChallengeRecord,
  SessionRecord,
  ShopRecord,
  VehicleRecord,
  BookingRecord,
  PaymentRecord,
  CouponRecord,
  BookingStatus,
} from "../types/domain.js";
import { InspectionRecord } from "../types/ai.js";
import {
  UserModel,
  OtpChallengeModel,
  SessionModel,
  ShopModel,
  VehicleModel,
  BookingModel,
  PaymentModel,
  CouponModel,
  InspectionModel,
} from "../models/schemas.js";
import {
  SEED_USERS,
  SEED_SHOPS,
  SEED_VEHICLES,
  SEED_BOOKINGS,
  SEED_PAYMENTS,
  SEED_COUPONS,
  SEED_INSPECTIONS,
} from "./seedData.js";
import { schedulesOverlap } from "../services/validation.js";

const logger = pino({ name: "ridehub-store" });

export class DatabaseUnavailableError extends Error {
  public readonly statusCode = 503;
  public readonly code = "DATABASE_UNAVAILABLE";
  constructor(message = "Database service is currently unavailable. Please retry shortly.") {
    super(message);
  }
}

export class ConflictError extends Error {
  public readonly statusCode = 409;
  public readonly code: string;
  constructor(message: string, code = "CONFLICT") {
    super(message);
    this.code = code;
  }
}

const ACTIVE_RESERVATION_STATUSES: BookingStatus[] = [
  "pending_partner_acceptance",
  "confirmed",
  "active",
];

// Per-vehicle async lock prevents concurrent double-booking races on the same server instance
const vehicleLocks = new Map<string, Promise<unknown>>();
async function withVehicleLock<T>(vehicleId: string, fn: () => Promise<T>): Promise<T> {
  const prev = vehicleLocks.get(vehicleId) || Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((res) => {
    release = res;
  });
  vehicleLocks.set(vehicleId, prev.then(() => current));
  await prev;
  try {
    return await fn();
  } finally {
    release();
    if (vehicleLocks.get(vehicleId) === current) {
      vehicleLocks.delete(vehicleId);
    }
  }
}

declare global {
  var __ridehubMongoosePromise: Promise<typeof mongoose> | undefined;
  var __ridehubMongoSeeded: boolean | undefined;
}

export async function ensureMongoConnection(): Promise<void> {
  if (!config.mongodbUri) {
    throw new DatabaseUnavailableError("MONGODB_URI is not configured.");
  }

  if (mongoose.connection.readyState === 1) return;

  try {
    if (!globalThis.__ridehubMongoosePromise) {
      globalThis.__ridehubMongoosePromise = mongoose.connect(config.mongodbUri, {
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 15000,
        maxPoolSize: 10,
      });
    }
    await globalThis.__ridehubMongoosePromise;
  } catch (err: unknown) {
    globalThis.__ridehubMongoosePromise = undefined;
    const message = err instanceof Error ? err.message : "Failed to connect to MongoDB";
    logger.error({ err: message }, "MongoDB connection failed");
    throw new DatabaseUnavailableError("Database connection failed. Please try again shortly.");
  }
}

export interface IRideHubStore {
  readonly dataSource: "mongodb" | "dev_memory";
  healthCheck(): Promise<{ ok: boolean; dataSource: "mongodb" | "dev_memory"; detail?: string }>;

  // Users & Auth
  findUserById(id: string): Promise<UserRecord | null>;
  findUserByPhone(phoneNormalized: string): Promise<UserRecord | null>;
  findUserByEmail(email: string): Promise<UserRecord | null>;
  listUsers(): Promise<UserRecord[]>;
  createUser(user: UserRecord): Promise<UserRecord>;
  updateUser(id: string, updates: Partial<UserRecord>): Promise<UserRecord | null>;

  // OTP Challenges
  getLatestOtpChallenge(phoneNormalized: string): Promise<OtpChallengeRecord | null>;
  saveOtpChallenge(challenge: OtpChallengeRecord): Promise<void>;
  updateOtpChallenge(id: string, updates: Partial<OtpChallengeRecord>): Promise<void>;

  // Sessions
  createSession(session: SessionRecord): Promise<void>;
  findSessionByTokenHash(tokenHash: string): Promise<SessionRecord | null>;
  revokeSessionByTokenHash(tokenHash: string): Promise<void>;
  revokeAllUserSessions(userId: string): Promise<void>;

  // Shops & Vehicles
  listShops(): Promise<ShopRecord[]>;
  findShopById(id: string): Promise<ShopRecord | null>;
  findShopByOwner(ownerId: string): Promise<ShopRecord | null>;
  createShop(shop: ShopRecord): Promise<ShopRecord>;
  updateShop(id: string, updates: Partial<ShopRecord>): Promise<ShopRecord | null>;

  listVehicles(): Promise<VehicleRecord[]>;
  findVehicleById(id: string): Promise<VehicleRecord | null>;
  createVehicle(vehicle: VehicleRecord): Promise<VehicleRecord>;
  updateVehicle(id: string, updates: Partial<VehicleRecord>): Promise<VehicleRecord | null>;
  deleteVehicle(id: string): Promise<boolean>;

  // Bookings & Overlap Checks
  listBookings(filter?: { customerId?: string; shopId?: string; vehicleId?: string }): Promise<BookingRecord[]>;
  findBookingById(id: string): Promise<BookingRecord | null>;
  findOverlappingBookings(
    vehicleId: string,
    pickupAt: string,
    returnAt: string,
    excludeBookingId?: string
  ): Promise<BookingRecord[]>;
  createBookingAtomic(booking: BookingRecord): Promise<BookingRecord>;
  extendBookingAtomic(
    bookingId: string,
    newReturnAt: string,
    additionalMinutes: number,
    extraCost: number
  ): Promise<BookingRecord>;
  updateBooking(id: string, updates: Partial<BookingRecord>): Promise<BookingRecord | null>;

  // Payments
  findPaymentByIdempotencyKey(key: string): Promise<PaymentRecord | null>;
  findPaymentById(id: string): Promise<PaymentRecord | null>;
  createPayment(payment: PaymentRecord): Promise<PaymentRecord>;
  updatePayment(id: string, updates: Partial<PaymentRecord>): Promise<PaymentRecord | null>;

  // Coupons & Inspections
  listCouponsByUser(userId: string): Promise<CouponRecord[]>;
  createCoupon(coupon: CouponRecord): Promise<CouponRecord>;
  updateCoupon(id: string, userId: string, updates: Partial<CouponRecord>): Promise<CouponRecord | null>;
  getInspection(bookingId: string): Promise<InspectionRecord | null>;
  saveInspection(record: InspectionRecord): Promise<InspectionRecord>;
}

class MongoRideHubStore implements IRideHubStore {
  public readonly dataSource = "mongodb" as const;

  private async ready(): Promise<void> {
    await ensureMongoConnection();
    if (!config.isProduction && !globalThis.__ridehubMongoSeeded) {
      const shopCount = await ShopModel.countDocuments();
      if (shopCount === 0) {
        await Promise.all([
          UserModel.insertMany(SEED_USERS),
          ShopModel.insertMany(SEED_SHOPS),
          VehicleModel.insertMany(SEED_VEHICLES),
          BookingModel.insertMany(SEED_BOOKINGS),
          PaymentModel.insertMany(SEED_PAYMENTS),
          CouponModel.insertMany(SEED_COUPONS),
          InspectionModel.insertMany(SEED_INSPECTIONS),
        ]);
      }
      globalThis.__ridehubMongoSeeded = true;
    }
  }

  async healthCheck() {
    try {
      await ensureMongoConnection();
      return { ok: mongoose.connection.readyState === 1, dataSource: this.dataSource };
    } catch (err: unknown) {
      return {
        ok: false,
        dataSource: this.dataSource,
        detail: err instanceof Error ? err.message : "Database unavailable",
      };
    }
  }

  async findUserById(id: string) {
    await this.ready();
    return UserModel.findOne({ id }).lean<UserRecord | null>();
  }

  async findUserByPhone(phoneNormalized: string) {
    await this.ready();
    return UserModel.findOne({ phoneNormalized }).lean<UserRecord | null>();
  }

  async findUserByEmail(email: string) {
    await this.ready();
    return UserModel.findOne({ email: email.toLowerCase().trim() }).lean<UserRecord | null>();
  }

  async listUsers() {
    await this.ready();
    return UserModel.find().lean<UserRecord[]>();
  }

  async createUser(user: UserRecord) {
    await this.ready();
    await UserModel.create(user);
    return user;
  }

  async updateUser(id: string, updates: Partial<UserRecord>) {
    await this.ready();
    return UserModel.findOneAndUpdate(
      { id },
      { $set: { ...updates, updatedAt: new Date().toISOString() } },
      { new: true }
    ).lean<UserRecord | null>();
  }

  async getLatestOtpChallenge(phoneNormalized: string) {
    await this.ready();
    return OtpChallengeModel.findOne({ phoneNormalized })
      .sort({ createdAt: -1 })
      .lean<OtpChallengeRecord | null>();
  }

  async saveOtpChallenge(challenge: OtpChallengeRecord) {
    await this.ready();
    await OtpChallengeModel.updateMany(
      { phoneNormalized: challenge.phoneNormalized, consumed: false },
      { $set: { consumed: true } }
    );
    await OtpChallengeModel.create(challenge);
  }

  async updateOtpChallenge(id: string, updates: Partial<OtpChallengeRecord>) {
    await this.ready();
    await OtpChallengeModel.updateOne({ id }, { $set: updates });
  }

  async createSession(session: SessionRecord) {
    await this.ready();
    await SessionModel.create(session);
  }

  async findSessionByTokenHash(tokenHash: string) {
    await this.ready();
    return SessionModel.findOne({ tokenHash, revoked: false }).lean<SessionRecord | null>();
  }

  async revokeSessionByTokenHash(tokenHash: string) {
    await this.ready();
    await SessionModel.updateOne({ tokenHash }, { $set: { revoked: true } });
  }

  async revokeAllUserSessions(userId: string) {
    await this.ready();
    await SessionModel.updateMany({ userId }, { $set: { revoked: true } });
  }

  async listShops() {
    await this.ready();
    return ShopModel.find().lean<ShopRecord[]>();
  }

  async findShopById(id: string) {
    await this.ready();
    return ShopModel.findOne({ id }).lean<ShopRecord | null>();
  }

  async findShopByOwner(ownerId: string) {
    await this.ready();
    return ShopModel.findOne({ ownerId }).lean<ShopRecord | null>();
  }

  async createShop(shop: ShopRecord) {
    await this.ready();
    await ShopModel.create(shop);
    return shop;
  }

  async updateShop(id: string, updates: Partial<ShopRecord>) {
    await this.ready();
    return ShopModel.findOneAndUpdate({ id }, { $set: updates }, { new: true }).lean<ShopRecord | null>();
  }

  async listVehicles() {
    await this.ready();
    return VehicleModel.find().lean<VehicleRecord[]>();
  }

  async findVehicleById(id: string) {
    await this.ready();
    return VehicleModel.findOne({ id }).lean<VehicleRecord | null>();
  }

  async createVehicle(vehicle: VehicleRecord) {
    await this.ready();
    await VehicleModel.create(vehicle);
    return vehicle;
  }

  async updateVehicle(id: string, updates: Partial<VehicleRecord>) {
    await this.ready();
    return VehicleModel.findOneAndUpdate({ id }, { $set: updates }, { new: true }).lean<VehicleRecord | null>();
  }

  async deleteVehicle(id: string) {
    await this.ready();
    const res = await VehicleModel.deleteOne({ id });
    return res.deletedCount > 0;
  }

  async listBookings(filter?: { customerId?: string; shopId?: string; vehicleId?: string }) {
    await this.ready();
    const query: Record<string, string> = {};
    if (filter?.customerId) query.customerId = filter.customerId;
    if (filter?.shopId) query.shopId = filter.shopId;
    if (filter?.vehicleId) query.vehicleId = filter.vehicleId;
    return BookingModel.find(query).sort({ createdAt: -1 }).lean<BookingRecord[]>();
  }

  async findBookingById(id: string) {
    await this.ready();
    return BookingModel.findOne({ id }).lean<BookingRecord | null>();
  }

  async findOverlappingBookings(
    vehicleId: string,
    pickupAt: string,
    returnAt: string,
    excludeBookingId?: string
  ) {
    await this.ready();
    const candidates = await BookingModel.find({
      vehicleId,
      status: { $in: ACTIVE_RESERVATION_STATUSES },
      ...(excludeBookingId ? { id: { $ne: excludeBookingId } } : {}),
    }).lean<BookingRecord[]>();

    return candidates.filter((b) => schedulesOverlap(b.pickupAt, b.returnAt, pickupAt, returnAt));
  }

  async createBookingAtomic(booking: BookingRecord) {
    await this.ready();
    return withVehicleLock(booking.vehicleId, async () => {
      const vehicle = await VehicleModel.findOne({ id: booking.vehicleId }).lean<VehicleRecord | null>();
      if (!vehicle) {
        throw new ConflictError("Selected vehicle was not found.", "VEHICLE_NOT_FOUND");
      }
      if (!vehicle.available || vehicle.maintenanceMode) {
        throw new ConflictError(
          "This vehicle is currently unavailable or under scheduled maintenance.",
          "VEHICLE_UNAVAILABLE"
        );
      }

      const conflicts = await this.findOverlappingBookings(booking.vehicleId, booking.pickupAt, booking.returnAt);
      if (conflicts.length > 0) {
        throw new ConflictError(
          "This vehicle already has an overlapping reservation for the selected window.",
          "BOOKING_CONFLICT"
        );
      }

      await BookingModel.create(booking);
      return booking;
    });
  }

  async extendBookingAtomic(
    bookingId: string,
    newReturnAt: string,
    additionalMinutes: number,
    extraCost: number
  ) {
    await this.ready();
    const existing = await this.findBookingById(bookingId);
    if (!existing) throw new ConflictError("Booking not found.", "NOT_FOUND");

    return withVehicleLock(existing.vehicleId, async () => {
      const latest = await this.findBookingById(bookingId);
      if (!latest) throw new ConflictError("Booking not found.", "NOT_FOUND");

      const conflicts = await this.findOverlappingBookings(
        latest.vehicleId,
        latest.returnAt,
        newReturnAt,
        latest.id
      );
      if (conflicts.length > 0) {
        throw new ConflictError(
          "Extension blocked: this vehicle is already reserved for the upcoming slot.",
          "EXTENSION_CONFLICT"
        );
      }

      const updated = await BookingModel.findOneAndUpdate(
        { id: bookingId },
        {
          $set: {
            returnAt: newReturnAt,
            total: latest.total + extraCost,
            durationHours: latest.durationHours + Math.ceil(additionalMinutes / 60),
            isExtended: true,
            extendedMinutes: (latest.extendedMinutes || 0) + additionalMinutes,
            updatedAt: new Date().toISOString(),
          },
        },
        { new: true }
      ).lean<BookingRecord | null>();

      if (!updated) throw new ConflictError("Failed to extend booking.", "UPDATE_FAILED");
      return updated;
    });
  }

  async updateBooking(id: string, updates: Partial<BookingRecord>) {
    await this.ready();
    return BookingModel.findOneAndUpdate(
      { id },
      { $set: { ...updates, updatedAt: new Date().toISOString() } },
      { new: true }
    ).lean<BookingRecord | null>();
  }

  async findPaymentByIdempotencyKey(key: string) {
    await this.ready();
    return PaymentModel.findOne({ idempotencyKey: key }).lean<PaymentRecord | null>();
  }

  async findPaymentById(id: string) {
    await this.ready();
    return PaymentModel.findOne({ id }).lean<PaymentRecord | null>();
  }

  async createPayment(payment: PaymentRecord) {
    await this.ready();
    await PaymentModel.create(payment);
    return payment;
  }

  async updatePayment(id: string, updates: Partial<PaymentRecord>) {
    await this.ready();
    return PaymentModel.findOneAndUpdate({ id }, { $set: updates }, { new: true }).lean<PaymentRecord | null>();
  }

  async listCouponsByUser(userId: string) {
    await this.ready();
    return CouponModel.find({ userId }).lean<CouponRecord[]>();
  }

  async createCoupon(coupon: CouponRecord) {
    await this.ready();
    await CouponModel.create(coupon);
    return coupon;
  }

  async updateCoupon(id: string, userId: string, updates: Partial<CouponRecord>) {
    await this.ready();
    return CouponModel.findOneAndUpdate({ id, userId }, { $set: updates }, { new: true }).lean<CouponRecord | null>();
  }

  async getInspection(bookingId: string) {
    await this.ready();
    return InspectionModel.findOne({ bookingId }).lean<InspectionRecord | null>();
  }

  async saveInspection(record: InspectionRecord) {
    await this.ready();
    const updated = await InspectionModel.findOneAndUpdate(
      { bookingId: record.bookingId },
      { $set: record },
      { upsert: true, new: true }
    ).lean<InspectionRecord | null>();
    return updated || record;
  }
}

export class MemoryDevStore implements IRideHubStore {
  public readonly dataSource = "dev_memory" as const;
  private users: UserRecord[] = structuredClone(SEED_USERS);
  private otpChallenges: OtpChallengeRecord[] = [];
  private sessions: SessionRecord[] = [];
  private shops: ShopRecord[] = structuredClone(SEED_SHOPS);
  private vehicles: VehicleRecord[] = structuredClone(SEED_VEHICLES);
  private bookings: BookingRecord[] = structuredClone(SEED_BOOKINGS);
  private payments: PaymentRecord[] = structuredClone(SEED_PAYMENTS);
  private coupons: CouponRecord[] = structuredClone(SEED_COUPONS);
  private inspections: Map<string, InspectionRecord> = new Map(
    SEED_INSPECTIONS.map((rec) => [rec.bookingId, structuredClone(rec)])
  );

  reset(): void {
    this.users = structuredClone(SEED_USERS);
    this.otpChallenges = [];
    this.sessions = [];
    this.shops = structuredClone(SEED_SHOPS);
    this.vehicles = structuredClone(SEED_VEHICLES);
    this.bookings = structuredClone(SEED_BOOKINGS);
    this.payments = structuredClone(SEED_PAYMENTS);
    this.coupons = structuredClone(SEED_COUPONS);
    this.inspections = new Map(SEED_INSPECTIONS.map((rec) => [rec.bookingId, structuredClone(rec)]));
  }

  async healthCheck() {
    return {
      ok: true,
      dataSource: this.dataSource,
      detail: "Development in-memory store active (MONGODB_URI not configured).",
    };
  }

  async findUserById(id: string) {
    return this.users.find((u) => u.id === id) || null;
  }
  async findUserByPhone(phoneNormalized: string) {
    return this.users.find((u) => u.phoneNormalized === phoneNormalized) || null;
  }
  async findUserByEmail(email: string) {
    const target = email.toLowerCase().trim();
    return this.users.find((u) => u.email.toLowerCase() === target) || null;
  }
  async listUsers() {
    return structuredClone(this.users);
  }
  async createUser(user: UserRecord) {
    this.users.push(structuredClone(user));
    return user;
  }
  async updateUser(id: string, updates: Partial<UserRecord>) {
    const idx = this.users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    this.users[idx] = { ...this.users[idx], ...updates, updatedAt: new Date().toISOString() };
    return structuredClone(this.users[idx]);
  }

  async getLatestOtpChallenge(phoneNormalized: string) {
    const active = this.otpChallenges
      .filter((c) => c.phoneNormalized === phoneNormalized)
      .sort((a, b) => b.createdAt - a.createdAt);
    return active[0] ? structuredClone(active[0]) : null;
  }
  async saveOtpChallenge(challenge: OtpChallengeRecord) {
    this.otpChallenges.forEach((c) => {
      if (c.phoneNormalized === challenge.phoneNormalized && !c.consumed) c.consumed = true;
    });
    this.otpChallenges.push(structuredClone(challenge));
  }
  async updateOtpChallenge(id: string, updates: Partial<OtpChallengeRecord>) {
    const c = this.otpChallenges.find((item) => item.id === id);
    if (c) Object.assign(c, updates);
  }

  async createSession(session: SessionRecord) {
    this.sessions.push(structuredClone(session));
  }
  async findSessionByTokenHash(tokenHash: string) {
    const s = this.sessions.find((item) => item.tokenHash === tokenHash && !item.revoked);
    return s ? structuredClone(s) : null;
  }
  async revokeSessionByTokenHash(tokenHash: string) {
    const s = this.sessions.find((item) => item.tokenHash === tokenHash);
    if (s) s.revoked = true;
  }
  async revokeAllUserSessions(userId: string) {
    this.sessions.forEach((s) => {
      if (s.userId === userId) s.revoked = true;
    });
  }

  async listShops() {
    return structuredClone(this.shops);
  }
  async findShopById(id: string) {
    return structuredClone(this.shops.find((s) => s.id === id) || null);
  }
  async findShopByOwner(ownerId: string) {
    return structuredClone(this.shops.find((s) => s.ownerId === ownerId) || null);
  }
  async createShop(shop: ShopRecord) {
    this.shops.push(structuredClone(shop));
    return shop;
  }
  async updateShop(id: string, updates: Partial<ShopRecord>) {
    const idx = this.shops.findIndex((s) => s.id === id);
    if (idx === -1) return null;
    this.shops[idx] = { ...this.shops[idx], ...updates };
    return structuredClone(this.shops[idx]);
  }

  async listVehicles() {
    return structuredClone(this.vehicles);
  }
  async findVehicleById(id: string) {
    return structuredClone(this.vehicles.find((v) => v.id === id) || null);
  }
  async createVehicle(vehicle: VehicleRecord) {
    this.vehicles.unshift(structuredClone(vehicle));
    return vehicle;
  }
  async updateVehicle(id: string, updates: Partial<VehicleRecord>) {
    const idx = this.vehicles.findIndex((v) => v.id === id);
    if (idx === -1) return null;
    this.vehicles[idx] = { ...this.vehicles[idx], ...updates };
    return structuredClone(this.vehicles[idx]);
  }
  async deleteVehicle(id: string) {
    const before = this.vehicles.length;
    this.vehicles = this.vehicles.filter((v) => v.id !== id);
    return this.vehicles.length < before;
  }

  async listBookings(filter?: { customerId?: string; shopId?: string; vehicleId?: string }) {
    return structuredClone(
      this.bookings
        .filter((b) => {
          if (filter?.customerId && b.customerId !== filter.customerId) return false;
          if (filter?.shopId && b.shopId !== filter.shopId) return false;
          if (filter?.vehicleId && b.vehicleId !== filter.vehicleId) return false;
          return true;
        })
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    );
  }
  async findBookingById(id: string) {
    return structuredClone(this.bookings.find((b) => b.id === id) || null);
  }
  async findOverlappingBookings(
    vehicleId: string,
    pickupAt: string,
    returnAt: string,
    excludeBookingId?: string
  ) {
    return structuredClone(
      this.bookings.filter(
        (b) =>
          b.vehicleId === vehicleId &&
          b.id !== excludeBookingId &&
          ACTIVE_RESERVATION_STATUSES.includes(b.status) &&
          schedulesOverlap(b.pickupAt, b.returnAt, pickupAt, returnAt)
      )
    );
  }
  async createBookingAtomic(booking: BookingRecord) {
    return withVehicleLock(booking.vehicleId, async () => {
      const vehicle = this.vehicles.find((v) => v.id === booking.vehicleId);
      if (!vehicle) throw new ConflictError("Selected vehicle was not found.", "VEHICLE_NOT_FOUND");
      if (!vehicle.available || vehicle.maintenanceMode) {
        throw new ConflictError(
          "This vehicle is currently unavailable or under maintenance.",
          "VEHICLE_UNAVAILABLE"
        );
      }
      const conflicts = await this.findOverlappingBookings(booking.vehicleId, booking.pickupAt, booking.returnAt);
      if (conflicts.length > 0) {
        throw new ConflictError(
          "This vehicle already has an overlapping reservation for the selected window.",
          "BOOKING_CONFLICT"
        );
      }
      this.bookings.unshift(structuredClone(booking));
      return booking;
    });
  }
  async extendBookingAtomic(
    bookingId: string,
    newReturnAt: string,
    additionalMinutes: number,
    extraCost: number
  ) {
    const existing = this.bookings.find((b) => b.id === bookingId);
    if (!existing) throw new ConflictError("Booking not found.", "NOT_FOUND");

    return withVehicleLock(existing.vehicleId, async () => {
      const latest = this.bookings.find((b) => b.id === bookingId);
      if (!latest) throw new ConflictError("Booking not found.", "NOT_FOUND");

      const conflicts = await this.findOverlappingBookings(
        latest.vehicleId,
        latest.returnAt,
        newReturnAt,
        latest.id
      );
      if (conflicts.length > 0) {
        throw new ConflictError(
          "Extension blocked: this vehicle is already reserved for the upcoming slot.",
          "EXTENSION_CONFLICT"
        );
      }

      latest.returnAt = newReturnAt;
      latest.total += extraCost;
      latest.durationHours += Math.ceil(additionalMinutes / 60);
      latest.isExtended = true;
      latest.extendedMinutes = (latest.extendedMinutes || 0) + additionalMinutes;
      latest.updatedAt = new Date().toISOString();
      return structuredClone(latest);
    });
  }
  async updateBooking(id: string, updates: Partial<BookingRecord>) {
    const idx = this.bookings.findIndex((b) => b.id === id);
    if (idx === -1) return null;
    this.bookings[idx] = { ...this.bookings[idx], ...updates, updatedAt: new Date().toISOString() };
    return structuredClone(this.bookings[idx]);
  }

  async findPaymentByIdempotencyKey(key: string) {
    return structuredClone(this.payments.find((p) => p.idempotencyKey === key) || null);
  }
  async findPaymentById(id: string) {
    return structuredClone(this.payments.find((p) => p.id === id) || null);
  }
  async createPayment(payment: PaymentRecord) {
    this.payments.unshift(structuredClone(payment));
    return payment;
  }
  async updatePayment(id: string, updates: Partial<PaymentRecord>) {
    const idx = this.payments.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    this.payments[idx] = { ...this.payments[idx], ...updates };
    return structuredClone(this.payments[idx]);
  }

  async listCouponsByUser(userId: string) {
    return structuredClone(this.coupons.filter((c) => c.userId === userId));
  }
  async createCoupon(coupon: CouponRecord) {
    this.coupons.unshift(structuredClone(coupon));
    return coupon;
  }
  async updateCoupon(id: string, userId: string, updates: Partial<CouponRecord>) {
    const idx = this.coupons.findIndex((c) => c.id === id && c.userId === userId);
    if (idx === -1) return null;
    this.coupons[idx] = { ...this.coupons[idx], ...updates };
    return structuredClone(this.coupons[idx]);
  }

  async getInspection(bookingId: string) {
    return structuredClone(this.inspections.get(bookingId) || null);
  }
  async saveInspection(record: InspectionRecord) {
    this.inspections.set(record.bookingId, structuredClone(record));
    return structuredClone(record);
  }
}

class StrictUnavailableStore implements IRideHubStore {
  public readonly dataSource = "mongodb" as const;
  private fail(): never {
    throw new DatabaseUnavailableError("MONGODB_URI is not configured in production.");
  }
  async healthCheck() {
    return {
      ok: false,
      dataSource: "mongodb" as const,
      detail: "MONGODB_URI environment variable is missing in production.",
    };
  }
  findUserById = async () => this.fail();
  findUserByPhone = async () => this.fail();
  findUserByEmail = async () => this.fail();
  listUsers = async () => this.fail();
  createUser = async () => this.fail();
  updateUser = async () => this.fail();
  getLatestOtpChallenge = async () => this.fail();
  saveOtpChallenge = async () => this.fail();
  updateOtpChallenge = async () => this.fail();
  createSession = async () => this.fail();
  findSessionByTokenHash = async () => this.fail();
  revokeSessionByTokenHash = async () => this.fail();
  revokeAllUserSessions = async () => this.fail();
  listShops = async () => this.fail();
  findShopById = async () => this.fail();
  findShopByOwner = async () => this.fail();
  createShop = async () => this.fail();
  updateShop = async () => this.fail();
  listVehicles = async () => this.fail();
  findVehicleById = async () => this.fail();
  createVehicle = async () => this.fail();
  updateVehicle = async () => this.fail();
  deleteVehicle = async () => this.fail();
  listBookings = async () => this.fail();
  findBookingById = async () => this.fail();
  findOverlappingBookings = async () => this.fail();
  createBookingAtomic = async () => this.fail();
  extendBookingAtomic = async () => this.fail();
  updateBooking = async () => this.fail();
  findPaymentByIdempotencyKey = async () => this.fail();
  findPaymentById = async () => this.fail();
  createPayment = async () => this.fail();
  updatePayment = async () => this.fail();
  listCouponsByUser = async () => this.fail();
  createCoupon = async () => this.fail();
  updateCoupon = async () => this.fail();
  getInspection = async () => this.fail();
  saveInspection = async () => this.fail();
}

export const memoryDevStore = new MemoryDevStore();

export function getStore(): IRideHubStore {
  if (config.mongodbUri) {
    return new MongoRideHubStore();
  }
  if (!config.isProduction && config.allowDevMemoryStore) {
    return memoryDevStore;
  }
  return new StrictUnavailableStore();
}
