import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import {
  User,
  Shop,
  Vehicle,
  Booking,
  Coupon,
  Role,
  SearchState,
  PaymentMethod,
} from "../types";
import { apiRequest, ApiError } from "../api/client";
import { PREVIEW_SHOPS, PREVIEW_VEHICLES } from "../data/previewCatalog";
import { getDefaultSchedule } from "../utils/dateUtils";

interface SendOtpResult {
  otpSent: boolean;
  phone: string;
  expiresInSeconds: number;
  resendCooldownSeconds: number;
  devOtpPreview?: string;
}

interface CreateBookingPayload {
  vehicleId: string;
  pickupAt: string;
  returnAt: string;
  delivery: boolean;
  deliveryZoneId?: "local" | "coastal" | "extended" | "airport";
  deliveryAddress?: string;
  usePoints: boolean;
  agreementSigned: boolean;
  gpsConsentSigned: boolean;
  paymentMethod: PaymentMethod;
  upiVpa?: string;
  idempotencyKey?: string;
}

interface AppContextType {
  currentUser: User | null;
  activeRole: Role | null;
  authLoading: boolean;
  demoModeEnabled: boolean;
  shops: Shop[];
  vehicles: Vehicle[];
  bookings: Booking[];
  coupons: Coupon[];
  catalogLoading: boolean;
  catalogError: string | null;
  dataSource: string | null;
  searchState: SearchState;
  setSearchState: React.Dispatch<React.SetStateAction<SearchState>>;
  refreshCatalog: () => Promise<void>;
  refreshUserData: () => Promise<void>;
  sendOtp: (params: { name?: string; email: string; phone: string }) => Promise<SendOtpResult>;
  verifyOtp: (params: { phone: string; otp: string }) => Promise<User>;
  demoLogin: (userId: string) => Promise<User>;
  logout: () => Promise<void>;
  submitKyc: (formData: FormData) => Promise<User>;
  createBooking: (payload: CreateBookingPayload) => Promise<{ booking: Booking; earnedPoints: number; sandboxMode: boolean }>;
  cancelBooking: (bookingId: string) => Promise<{ refundAmount: number; refundPercent: number }>;
  extendRide: (
    bookingId: string,
    additionalMinutes: number
  ) => Promise<{ success: boolean; message: string; blocked?: boolean; replacementVehicle?: Vehicle | null }>;
  returnRide: (bookingId: string, rating: number, review: string) => Promise<Coupon | null>;
  redeemCoupon: (couponId: string) => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [demoModeEnabled, setDemoModeEnabled] = useState<boolean>(false);

  const [shops, setShops] = useState<Shop[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [catalogLoading, setCatalogLoading] = useState<boolean>(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [dataSource, setDataSource] = useState<string | null>(null);

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);

  const [searchState, setSearchState] = useState<SearchState>(() => {
    const def = getDefaultSchedule();
    return {
      vehicleType: "all",
      location: "Panaji, Goa",
      pickupAt: def.pickupAt,
      returnAt: def.returnAt,
      durationHours: def.durationHours,
      searchQuery: "",
    };
  });

  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      const [shopsRes, vehiclesRes] = await Promise.all([
        apiRequest<{ shops: Shop[]; dataSource?: string }>("/api/shops"),
        apiRequest<{ vehicles: Vehicle[]; dataSource?: string }>("/api/vehicles"),
      ]);
      const fetchedShops = shopsRes.shops || [];
      const fetchedVehicles = vehiclesRes.vehicles || [];
      if (fetchedVehicles.length === 0) {
        setShops(PREVIEW_SHOPS);
        setVehicles(PREVIEW_VEHICLES);
        setDataSource("preview-showcase");
      } else {
        setShops(fetchedShops);
        setVehicles(fetchedVehicles);
        setDataSource(vehiclesRes.dataSource || shopsRes.dataSource || null);
      }
    } catch (err: unknown) {
      // Frontend-first preview showcase when backend/DB is unreachable or not configured yet
      if (
        err instanceof ApiError &&
        (err.status === 0 || err.status >= 500 || err.code === "NETWORK_ERROR")
      ) {
        setShops(PREVIEW_SHOPS);
        setVehicles(PREVIEW_VEHICLES);
        setDataSource("preview-showcase");
        setCatalogError(null);
      } else {
        setShops([]);
        setVehicles([]);
        const message =
          err instanceof ApiError
            ? err.message
            : "Unable to load vehicle marketplace from the server.";
        setCatalogError(message);
      }
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  const refreshUserData = useCallback(async () => {
    try {
      const [bookingsRes, rewardsRes] = await Promise.all([
        apiRequest<{ bookings: Booking[] }>("/api/bookings"),
        apiRequest<{ points: number; coupons: Coupon[] }>("/api/rewards"),
      ]);
      setBookings(bookingsRes.bookings || []);
      setCoupons(rewardsRes.coupons || []);
      setCurrentUser((prev) => (prev ? { ...prev, points: rewardsRes.points } : prev));
    } catch {
      // Ignore if session expired; handled by session check
    }
  }, []);

  // Bootstrap session + catalog on initial load
  useEffect(() => {
    let active = true;
    async function init() {
      setAuthLoading(true);
      try {
        const sessionRes = await apiRequest<{
          authenticated: boolean;
          user: User | null;
          demoModeEnabled: boolean;
        }>("/api/auth/session");
        if (!active) return;
        setDemoModeEnabled(Boolean(sessionRes.demoModeEnabled));
        if (sessionRes.authenticated && sessionRes.user) {
          setCurrentUser(sessionRes.user);
          await refreshUserData();
        } else {
          setCurrentUser(null);
          setBookings([]);
          setCoupons([]);
        }
      } catch {
        if (active) {
          setCurrentUser(null);
          setBookings([]);
          setCoupons([]);
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    }

    void init();
    void refreshCatalog();
    return () => {
      active = false;
    };
  }, [refreshCatalog, refreshUserData]);

  const sendOtp = async (params: { name?: string; email: string; phone: string }) => {
    return apiRequest<SendOtpResult>("/api/auth/otp/send", {
      method: "POST",
      body: JSON.stringify(params),
    });
  };

  const verifyOtp = async (params: { phone: string; otp: string }) => {
    // Clear previous user's bookings/coupons/drafts immediately on account verification
    setBookings([]);
    setCoupons([]);
    sessionStorage.removeItem("ridehub_booking_draft");

    const res = await apiRequest<{ authenticated: boolean; user: User }>("/api/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify(params),
    });
    setCurrentUser(res.user);
    await refreshUserData();
    return res.user;
  };

  const demoLogin = async (userId: string) => {
    setBookings([]);
    setCoupons([]);
    sessionStorage.removeItem("ridehub_booking_draft");

    const res = await apiRequest<{ authenticated: boolean; user: User }>("/api/auth/demo-login", {
      method: "POST",
      body: JSON.stringify({ userId }),
    });
    setCurrentUser(res.user);
    await refreshUserData();
    return res.user;
  };

  const logout = async () => {
    try {
      await apiRequest("/api/auth/logout", { method: "POST" });
    } finally {
      setCurrentUser(null);
      setBookings([]);
      setCoupons([]);
      sessionStorage.removeItem("ridehub_booking_draft");
      localStorage.removeItem("ridehub_currentUser");
      localStorage.removeItem("ridehub_bookings");
      localStorage.removeItem("ridehub_coupons");
      localStorage.removeItem("ridehub_users");
    }
  };

  const submitKyc = async (formData: FormData) => {
    const res = await apiRequest<{ user: User }>("/api/auth/kyc", {
      method: "POST",
      body: formData,
    });
    setCurrentUser(res.user);
    return res.user;
  };

  const createBooking = async (payload: CreateBookingPayload) => {
    const headers: Record<string, string> = {};
    if (payload.idempotencyKey) {
      headers["Idempotency-Key"] = payload.idempotencyKey;
    }
    const res = await apiRequest<{
      booking: Booking;
      pointsBalance: number;
      earnedPoints: number;
      sandboxMode: boolean;
    }>("/api/bookings", {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });

    setCurrentUser((prev) => (prev ? { ...prev, points: res.pointsBalance } : prev));
    await Promise.all([refreshUserData(), refreshCatalog()]);
    return {
      booking: res.booking,
      earnedPoints: res.earnedPoints,
      sandboxMode: res.sandboxMode,
    };
  };

  const cancelBooking = async (bookingId: string) => {
    const res = await apiRequest<{
      booking: Booking;
      refund: { totalRefund: number; refundPercent: number };
    }>(`/api/bookings/${encodeURIComponent(bookingId)}/cancel`, {
      method: "POST",
    });
    await Promise.all([refreshUserData(), refreshCatalog()]);
    return {
      refundAmount: res.refund.totalRefund,
      refundPercent: res.refund.refundPercent,
    };
  };

  const extendRide = async (bookingId: string, additionalMinutes: number) => {
    try {
      const res = await apiRequest<{ booking: Booking; message: string }>(
        `/api/bookings/${encodeURIComponent(bookingId)}/extend`,
        {
          method: "POST",
          body: JSON.stringify({ additionalMinutes }),
        }
      );
      await refreshUserData();
      return { success: true, message: res.message };
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 409) {
        return {
          success: false,
          blocked: true,
          message: err.message,
          replacementVehicle: (err.details?.replacementVehicle as Vehicle | null) || null,
        };
      }
      return {
        success: false,
        message: err instanceof Error ? err.message : "Failed to extend ride.",
      };
    }
  };

  const returnRide = async (bookingId: string, rating: number, review: string) => {
    const res = await apiRequest<{ booking: Booking; unlockedCoupon: Coupon | null }>(
      `/api/bookings/${encodeURIComponent(bookingId)}/return`,
      {
        method: "POST",
        body: JSON.stringify({ rating, review }),
      }
    );
    await Promise.all([refreshUserData(), refreshCatalog()]);
    return res.unlockedCoupon;
  };

  const redeemCoupon = async (couponId: string) => {
    await apiRequest(`/api/coupons/${encodeURIComponent(couponId)}/redeem`, {
      method: "POST",
    });
    await refreshUserData();
  };

  const activeRole = currentUser?.role ?? null;

  return (
    <AppContext.Provider
      value={{
        currentUser,
        activeRole,
        authLoading,
        demoModeEnabled,
        shops,
        vehicles,
        bookings,
        coupons,
        catalogLoading,
        catalogError,
        dataSource,
        searchState,
        setSearchState,
        refreshCatalog,
        refreshUserData,
        sendOtp,
        verifyOtp,
        demoLogin,
        logout,
        submitKyc,
        createBooking,
        cancelBooking,
        extendRide,
        returnRide,
        redeemCoupon,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within an AppProvider");
  return ctx;
};
