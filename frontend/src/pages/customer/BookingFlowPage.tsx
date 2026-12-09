import React, { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { apiRequest, ApiError } from "../../api/client";
import { getPreviewVehicleById } from "../../data/previewCatalog";
import { handleVehicleImgError, resolveVehicleImageSrc } from "../../utils/vehicleMedia";
import { formatINR } from "../../utils/formatters";
import {
  DELIVERY_ZONES,
  TIME_SLOTS,
  addHoursToIso,
  calculateClientPricing,
  combineIstDateAndTimeToIso,
  formatDisplayDateTime,
  formatDurationLabel,
  formatIstDateInput,
  formatIstSlotLabel,
  isValidUpiVpa,
  validateScheduleRange,
} from "../../utils/dateUtils";
import { Booking, PaymentMethod, Shop, Vehicle } from "../../types";
import { ErrorState, LoadingSkeletonGrid } from "../../components/ui/StateBlocks";
import { PageBanner } from "../../components/common/PageBanner";
import confetti from "canvas-confetti";
import {
  Calendar,
  Clock,
  Truck,
  Coins,
  CheckCircle2,
  QrCode,
  Smartphone,
  ChevronRight,
  Info,
  KeyRound,
  AlertCircle,
  ShieldCheck,
  Copy,
  FileCheck2,
  Phone,
  Sparkles,
} from "lucide-react";

interface DraftState {
  step: number;
  pickupAt: string;
  returnAt: string;
  deliveryOption: "self" | "doorstep";
  deliveryZoneId: "local" | "coastal" | "extended" | "airport";
  deliveryAddress: string;
  usePoints: boolean;
  paymentMethod: PaymentMethod;
  idempotencyKey: string;
}

export const BookingFlowPage: React.FC = () => {
  const { vehicleId } = useParams<{ vehicleId: string }>();
  const navigate = useNavigate();
  const { currentUser, searchState, setSearchState, createBooking } = useApp();

  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [shop, setShop] = useState<Shop | null>(null);
  const [loadingVehicle, setLoadingVehicle] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const draftKey = `ridehub_booking_draft_${vehicleId || "default"}`;

  const loadInitialDraft = (): DraftState => {
    try {
      const raw = sessionStorage.getItem(draftKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<DraftState>;
        if (parsed.pickupAt && parsed.returnAt) {
          return {
            step: parsed.step && parsed.step >= 1 && parsed.step <= 4 ? parsed.step : 1,
            pickupAt: parsed.pickupAt,
            returnAt: parsed.returnAt,
            deliveryOption: parsed.deliveryOption === "doorstep" ? "doorstep" : "self",
            deliveryZoneId: parsed.deliveryZoneId || "local",
            deliveryAddress: parsed.deliveryAddress || "",
            usePoints: Boolean(parsed.usePoints),
            paymentMethod: parsed.paymentMethod || "upi_vpa",
            idempotencyKey: parsed.idempotencyKey || `idem-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          };
        }
      }
    } catch {
      // ignore corrupted draft
    }
    return {
      step: 1,
      pickupAt: searchState.pickupAt,
      returnAt: searchState.returnAt,
      deliveryOption: "self",
      deliveryZoneId: "local",
      deliveryAddress: "",
      usePoints: false,
      paymentMethod: "upi_vpa",
      idempotencyKey: `idem-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    };
  };

  const [initial] = useState<DraftState>(() => loadInitialDraft());
  const [currentStep, setCurrentStep] = useState<number>(initial.step);
  const [pickupDate, setPickupDate] = useState<string>(() => formatIstDateInput(initial.pickupAt));
  const [pickupTime, setPickupTime] = useState<string>(() => formatIstSlotLabel(initial.pickupAt));
  const [returnDate, setReturnDate] = useState<string>(() => formatIstDateInput(initial.returnAt));
  const [returnTime, setReturnTime] = useState<string>(() => formatIstSlotLabel(initial.returnAt));

  const [deliveryOption, setDeliveryOption] = useState<"self" | "doorstep">(initial.deliveryOption);
  const [deliveryZoneId, setDeliveryZoneId] = useState<"local" | "coastal" | "extended" | "airport">(
    initial.deliveryZoneId
  );
  const [deliveryAddress, setDeliveryAddress] = useState<string>(initial.deliveryAddress);
  const [usePoints, setUsePoints] = useState<boolean>(initial.usePoints);

  // Consent checkboxes MUST start unchecked by default (explicit opt-in)
  const [agreementChecked, setAgreementChecked] = useState<boolean>(false);
  const [gpsConsentChecked, setGpsConsentChecked] = useState<boolean>(false);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(initial.paymentMethod);
  const [upiVpa, setUpiVpa] = useState<string>("");
  const [idempotencyKey] = useState<string>(initial.idempotencyKey);

  const [availabilityStatus, setAvailabilityStatus] = useState<{
    checking: boolean;
    available: boolean;
    reason?: string;
  }>({ checking: false, available: true });

  const [stepError, setStepError] = useState<string | null>(null);
  const [isProcessingPayment, setIsProcessingPayment] = useState<boolean>(false);
  const [confirmedBooking, setConfirmedBooking] = useState<{
    booking: Booking;
    sandboxMode: boolean;
  } | null>(null);

  const [todayIst] = useState<string>(() => formatIstDateInput(new Date().toISOString()));

  useEffect(() => {
    let active = true;
    async function load() {
      if (!vehicleId) return;
      setLoadingVehicle(true);
      setLoadError(null);
      try {
        const res = await apiRequest<{ vehicle: Vehicle; shop: Shop | null }>(
          `/api/vehicles/${encodeURIComponent(vehicleId)}`
        );
        if (!active) return;
        setVehicle(res.vehicle);
        setShop(res.shop);
      } catch (err: unknown) {
        if (!active) return;
        const preview =
          err instanceof ApiError && (err.status === 0 || err.status >= 500 || err.code === "NETWORK_ERROR")
            ? getPreviewVehicleById(vehicleId)
            : null;
        if (preview) {
          setVehicle(preview.vehicle);
          setShop(preview.shop);
          setLoadError(null);
        } else {
          setLoadError(err instanceof Error ? err.message : "Failed to load vehicle.");
        }
      } finally {
        if (active) setLoadingVehicle(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [vehicleId]);

  const pickupAtIso = combineIstDateAndTimeToIso(pickupDate, pickupTime) || "";
  const returnAtIso = combineIstDateAndTimeToIso(returnDate, returnTime) || "";
  const scheduleValidation = validateScheduleRange(pickupAtIso, returnAtIso);

  // Persist non-sensitive booking draft across accidental refreshes (F5)
  useEffect(() => {
    if (currentStep >= 5 || !pickupAtIso || !returnAtIso) return;
    const draft: DraftState = {
      step: currentStep,
      pickupAt: pickupAtIso,
      returnAt: returnAtIso,
      deliveryOption,
      deliveryZoneId,
      deliveryAddress,
      usePoints,
      paymentMethod,
      idempotencyKey,
    };
    sessionStorage.setItem(draftKey, JSON.stringify(draft));
  }, [
    draftKey,
    currentStep,
    pickupAtIso,
    returnAtIso,
    deliveryOption,
    deliveryZoneId,
    deliveryAddress,
    usePoints,
    paymentMethod,
    idempotencyKey,
  ]);

  const checkAvailability = useCallback(async () => {
    if (!vehicleId || !scheduleValidation.valid) return;
    setAvailabilityStatus({ checking: true, available: true });
    try {
      const res = await apiRequest<{ available: boolean; reason?: string }>(
        `/api/vehicles/${encodeURIComponent(vehicleId)}/availability?pickupAt=${encodeURIComponent(
          pickupAtIso
        )}&returnAt=${encodeURIComponent(returnAtIso)}`
      );
      setAvailabilityStatus({ checking: false, available: res.available, reason: res.reason });
    } catch (err: unknown) {
      setAvailabilityStatus({
        checking: false,
        available: false,
        reason: err instanceof Error ? err.message : "Unable to verify vehicle availability.",
      });
    }
  }, [vehicleId, pickupAtIso, returnAtIso, scheduleValidation.valid]);

  useEffect(() => {
    void checkAvailability();
  }, [checkAvailability]);

  const handleQuickDuration = (hours: number) => {
    if (!pickupAtIso) return;
    const nextRetIso = addHoursToIso(pickupAtIso, hours);
    setReturnDate(formatIstDateInput(nextRetIso));
    setReturnTime(formatIstSlotLabel(nextRetIso));
    setStepError(null);
  };

  if (loadingVehicle) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10">
        <LoadingSkeletonGrid count={2} />
      </div>
    );
  }

  if (loadError || !vehicle || !shop) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <ErrorState
          title="Vehicle Unavailable for Booking"
          message={loadError || "Could not load vehicle or garage details."}
          onRetry={() => navigate("/explore")}
        />
      </div>
    );
  }

  const pricing = calculateClientPricing({
    durationHours: scheduleValidation.valid ? scheduleValidation.durationHours : 1,
    pricePerHour: vehicle.pricePerHour,
    pricePerDay: vehicle.pricePerDay,
    deposit: vehicle.deposit,
    delivery: deliveryOption === "doorstep",
    deliveryZoneId,
    requestedPoints: usePoints ? currentUser?.points || 0 : 0,
    availablePoints: currentUser?.points || 0,
  });

  const selectedZone = DELIVERY_ZONES.find((z) => z.id === deliveryZoneId) || DELIVERY_ZONES[0];

  const handleContinueStep1 = () => {
    setStepError(null);
    if (!scheduleValidation.valid) {
      setStepError(scheduleValidation.error || "Please select valid pick-up and return times.");
      return;
    }
    if (!availabilityStatus.available) {
      setStepError(availabilityStatus.reason || "This vehicle is unavailable for the chosen window.");
      return;
    }
    setSearchState((prev) => ({
      ...prev,
      pickupAt: pickupAtIso,
      returnAt: returnAtIso,
      durationHours: scheduleValidation.durationHours,
    }));
    setCurrentStep(2);
  };

  const handleContinueStep2 = () => {
    setStepError(null);
    if (deliveryOption === "doorstep" && deliveryAddress.trim().length < 5) {
      setStepError("Please enter a complete doorstep delivery address (minimum 5 characters).");
      return;
    }
    setCurrentStep(3);
  };

  const handleContinueStep3 = () => {
    setStepError(null);
    if (!agreementChecked || !gpsConsentChecked) {
      setStepError("Please read and accept both the rental terms and GPS telemetry consent.");
      return;
    }
    setCurrentStep(4);
  };

  const handlePayAndConfirm = async () => {
    setStepError(null);
    if (isProcessingPayment) return;

    if (paymentMethod === "upi_vpa" && !isValidUpiVpa(upiVpa)) {
      setStepError("Enter a valid UPI VPA (e.g. rahul@okhdfcbank) or switch to QR / App Intent.");
      return;
    }

    setIsProcessingPayment(true);
    try {
      const result = await createBooking({
        vehicleId: vehicle.id,
        pickupAt: pickupAtIso,
        returnAt: returnAtIso,
        delivery: deliveryOption === "doorstep",
        deliveryZoneId: deliveryOption === "doorstep" ? deliveryZoneId : undefined,
        deliveryAddress: deliveryOption === "doorstep" ? deliveryAddress.trim() : undefined,
        usePoints,
        agreementSigned: true,
        gpsConsentSigned: true,
        paymentMethod,
        upiVpa: paymentMethod === "upi_vpa" ? upiVpa.trim() : undefined,
        idempotencyKey,
      });

      sessionStorage.removeItem(draftKey);
      setConfirmedBooking({ booking: result.booking, sandboxMode: result.sandboxMode });
      setCurrentStep(5);
      confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
    } catch (err: unknown) {
      const message =
        err instanceof ApiError ? err.message : "Payment or reservation failed. Please verify availability and retry.";
      setStepError(message);
      await checkAvailability();
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const isVpaInvalid = paymentMethod === "upi_vpa" && !isValidUpiVpa(upiVpa);

  // Reusable itemized summary shown consistently in right checkout sidebar
  const PriceSummaryCard = (
    <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 shadow-xs space-y-4 text-xs">
      <div className="flex justify-between items-center pb-3 border-b border-[#E2E8F0]">
        <h2 className="font-heading font-bold text-base text-[#172B45]">Payment Summary</h2>
        {pricing.dailyCapApplied && (
          <span className="text-[10px] font-bold bg-green-50 text-[#16A34A] border border-green-200 px-2 py-0.5 rounded-full">
            Daily Cap Applied
          </span>
        )}
      </div>
      <div className="space-y-2.5">
        <div className="flex justify-between text-[#475569]">
          <span>Rental Charges ({formatDurationLabel(pricing.durationHours)}):</span>
          <span className="text-[#172B45] tabular-nums font-bold">{formatINR(pricing.baseAmount)}</span>
        </div>
        {deliveryOption === "doorstep" && (
          <div className="flex justify-between text-[#475569]">
            <span>Doorstep Delivery ({selectedZone.name}):</span>
            <span className="text-[#172B45] tabular-nums font-bold">
              +{formatINR(pricing.deliveryFee)}
            </span>
          </div>
        )}
        <div className="flex justify-between text-[#475569]">
          <span>Platform Operational Fee:</span>
          <span className="text-[#172B45] tabular-nums font-bold">
            +{formatINR(pricing.platformFee)}
          </span>
        </div>
        <div className="flex justify-between text-[#475569]">
          <span>Refundable Security Deposit:</span>
          <span className="text-[#16A34A] tabular-nums font-bold">{formatINR(pricing.deposit)}</span>
        </div>
        {pricing.discountPointsUsed > 0 && (
          <div className="flex justify-between text-[#2563EB] font-bold">
            <span>Loyalty Points Discount ({pricing.discountPointsUsed} pts):</span>
            <span className="tabular-nums">-{formatINR(pricing.discountAmount)}</span>
          </div>
        )}
      </div>

      <div className="p-3.5 rounded-xl bg-[#EAF2FC] border border-[#DBEAFE] flex justify-between items-center">
        <span className="font-heading font-bold text-sm text-[#172B45]">Amount to Pay Now</span>
        <span className="font-heading font-extrabold text-lg text-[#2563EB] tabular-nums">
          {formatINR(pricing.total)}
        </span>
      </div>

      <div className="p-3.5 rounded-xl bg-green-50 border border-green-200 space-y-1">
        <div className="flex items-center justify-between font-bold text-[#15803D]">
          <span className="flex items-center gap-1.5">
            <ShieldCheck size={14} /> Refundable Security Deposit
          </span>
          <span className="tabular-nums">{formatINR(pricing.deposit)}</span>
        </div>
        <p className="text-[11px] text-green-800 leading-relaxed">
          Held securely in RideHub escrow and returned automatically after clean vehicle drop-off.
        </p>
      </div>

      <ul className="space-y-1.5 pt-2 border-t border-[#E2E8F0] text-[11px] text-[#475569]">
        <li className="flex items-center gap-2">
          <CheckCircle2 size={13} className="text-[#16A34A] shrink-0" />
          <span>Atomic slot lock prevents double bookings</span>
        </li>
        <li className="flex items-center gap-2">
          <CheckCircle2 size={13} className="text-[#16A34A] shrink-0" />
          <span>Idempotent UPI checkout verification</span>
        </li>
      </ul>
    </div>
  );

  return (
    <div className="pb-16 space-y-6">
      <PageBanner
        eyebrow={currentStep < 5 ? "Secure Booking Funnel" : "Reservation Summary"}
        title={
          currentStep === 5 && confirmedBooking
            ? confirmedBooking.booking.status === "pending_partner_acceptance"
              ? "Booking Request Submitted!"
              : "Rental Booked Successfully!"
            : "Rental Checkout"
        }
        accentWord={currentStep < 5 ? "Checkout" : undefined}
        subtitle={
          currentStep === 5
            ? "Your vehicle reservation and escrow payment summary are verified below."
            : `Reserve ${vehicle.model} from ${shop.name} (${shop.area}, ${shop.city})`
        }
        backTo={currentStep < 5 ? `/vehicle/${vehicle.id}` : "/rides"}
        backLabel={currentStep < 5 ? "Back to Vehicle Details" : "Go to My Rides"}
        successBadge={currentStep === 5}
        centerTitle={currentStep === 5}
      >
        {currentStep < 5 && (
          <div className="bg-[#F8FBFF] text-[#172B45] rounded-2xl p-3.5 border border-[#D4E1F0] shadow-[0_14px_34px_rgba(15,23,42,0.06)] grid grid-cols-4 gap-2">
            {[
              { num: 1, label: "Schedule" },
              { num: 2, label: "Delivery & Points" },
              { num: 3, label: "Rental Agreement" },
              { num: 4, label: "Checkout & Payment" },
            ].map((s) => {
              const isCurrent = currentStep === s.num;
              const isDone = currentStep > s.num;
              return (
                <button
                  type="button"
                  key={s.num}
                  disabled={!isDone}
                  onClick={() => isDone && setCurrentStep(s.num)}
                  className={`flex items-center justify-center gap-2 text-xs font-bold py-2.5 px-2 rounded-xl transition-colors ${
                    isCurrent
                      ? "bg-[#2563EB] text-white shadow-xs"
                      : isDone
                        ? "bg-green-50 text-[#15803D] border border-green-200 cursor-pointer"
                        : "bg-[#F8FAFC] text-[#64748B]"
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] shrink-0 ${
                      isCurrent
                        ? "bg-white text-[#2563EB]"
                        : isDone
                          ? "bg-[#16A34A] text-white"
                          : "bg-white border border-[#E2E8F0]"
                    }`}
                  >
                    {isDone ? "✓" : s.num}
                  </span>
                  <span className="hidden md:inline truncate">{s.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </PageBanner>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {currentUser && currentUser.docsStatus !== "Verified" && currentStep < 5 && (
          <div className="p-4 rounded-2xl bg-[#EAF2FC] border border-[#DBEAFE] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-[#172B45]">
              <Info size={16} className="text-[#2563EB] shrink-0 mt-0.5" />
              <div>
                <strong>KYC Status: {currentUser.docsStatus}</strong>
                <p className="text-[#64748B]">
                  You can complete reservation now; approved Driving Licence verification is checked prior to handover.
                </p>
              </div>
            </div>
            <Link
              to="/verify"
              className="text-xs font-bold bg-white hover:bg-slate-50 text-[#2563EB] border border-blue-200 px-3.5 py-2 rounded-xl shrink-0"
            >
              Complete KYC Verification
            </Link>
          </div>
        )}

        {currentStep < 5 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-5">
              {/* Compact Vehicle & Renter Strip */}
              <div className="bg-white rounded-2xl border border-[#D4E1F0] p-4 sm:p-5 shadow-[0_6px_22px_rgba(15,23,42,0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <img
                    src={resolveVehicleImageSrc(vehicle.images[0], vehicle.model, vehicle.type)}
                    alt={vehicle.model}
                    onError={(e) => handleVehicleImgError(e, vehicle.model, vehicle.type)}
                    className="w-24 h-16 rounded-xl object-cover border border-[#D4E1F0] shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h2 className="font-heading font-bold text-base sm:text-lg text-[#172B45] truncate">
                        {vehicle.model}
                      </h2>
                      <span className="verified-seal">Verified Partner</span>
                    </div>
                    <p className="text-xs text-[#64748B] truncate">
                      {shop.name} · {shop.area}, {shop.city}
                    </p>
                  </div>
                </div>
                <div className="text-xs text-[#64748B] sm:text-right shrink-0">
                  <span className="block font-bold text-[#172B45]">{currentUser?.name}</span>
                  <span>KYC: {currentUser?.docsStatus}</span>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#E2E8F0] shadow-xs space-y-6">
                {stepError && (
                  <div
                    role="alert"
                    className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-[#DC2626] flex items-start gap-2"
                  >
                    <AlertCircle size={16} className="shrink-0 mt-0.5" />
                    <span>{stepError}</span>
                  </div>
                )}

        {/* STEP 1: Schedule & Availability */}
        {currentStep === 1 && (
          <div className="space-y-6">
            <div>
              <span className="eyebrow-label block mb-1">STEP 01 / 04</span>
              <h2 className="font-heading font-bold text-xl text-[#0F172A]">
                Confirm Rental Dates & Schedule
              </h2>
              <p className="text-xs text-[#64748B] mt-1">
                Your homepage schedule is preserved automatically. Hourly rentals are automatically capped at {formatINR(vehicle.pricePerDay)}/24h day.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] space-y-2">
                <label htmlFor="book-pickup-date" className="text-xs font-bold text-[#0F172A] flex items-center gap-1.5">
                  <Calendar size={14} className="text-[#2563EB]" /> Pick-up Date & Time (IST)
                </label>
                <input
                  id="book-pickup-date"
                  type="date"
                  value={pickupDate}
                  min={todayIst}
                  onChange={(e) => setPickupDate(e.target.value)}
                  className="w-full bg-white border border-[#E2E8F0] rounded-lg px-3 py-2 text-xs font-bold text-[#0F172A] tabular-nums"
                />
                <label htmlFor="book-pickup-time" className="sr-only">
                  Pick-up Time
                </label>
                <select
                  id="book-pickup-time"
                  value={pickupTime}
                  onChange={(e) => setPickupTime(e.target.value)}
                  className="w-full bg-white border border-[#E2E8F0] rounded-lg px-3 py-2 text-xs font-semibold text-[#0F172A]"
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={`bp-${slot}`} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-4 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] space-y-2">
                <label htmlFor="book-return-date" className="text-xs font-bold text-[#0F172A] flex items-center gap-1.5">
                  <Clock size={14} className="text-[#2563EB]" /> Return Date & Time (IST)
                </label>
                <input
                  id="book-return-date"
                  type="date"
                  value={returnDate}
                  min={pickupDate || todayIst}
                  onChange={(e) => setReturnDate(e.target.value)}
                  className="w-full bg-white border border-[#E2E8F0] rounded-lg px-3 py-2 text-xs font-bold text-[#0F172A] tabular-nums"
                />
                <label htmlFor="book-return-time" className="sr-only">
                  Return Time
                </label>
                <select
                  id="book-return-time"
                  value={returnTime}
                  onChange={(e) => setReturnTime(e.target.value)}
                  className="w-full bg-white border border-[#E2E8F0] rounded-lg px-3 py-2 text-xs font-semibold text-[#0F172A]"
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={`br-${slot}`} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#64748B]">Quick Adjust:</span>
              {[
                { label: "4 Hours", hours: 4 },
                { label: "8 Hours", hours: 8 },
                { label: "1 Day (24h)", hours: 24 },
                { label: "2 Days", hours: 48 },
                { label: "3 Days", hours: 72 },
                { label: "1 Week", hours: 168 },
              ].map((preset) => (
                <button
                  type="button"
                  key={preset.hours}
                  onClick={() => handleQuickDuration(preset.hours)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    scheduleValidation.valid && scheduleValidation.durationHours === preset.hours
                      ? "bg-[#0F172A] text-white"
                      : "bg-[#F8FAFC] hover:bg-slate-100 text-[#0F172A] border border-[#E2E8F0]"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Live Availability Status */}
            {!scheduleValidation.valid ? (
              <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-[#DC2626] flex items-center gap-2">
                <AlertCircle size={15} />
                <span>{scheduleValidation.error}</span>
              </div>
            ) : availabilityStatus.checking ? (
              <p className="text-xs text-[#64748B]">Checking live vehicle calendar for overlapping bookings...</p>
            ) : !availabilityStatus.available ? (
              <div role="alert" className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-[#DC2626] flex items-start gap-2">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <div>
                  <strong>Unavailable for Selected Window:</strong>
                  <p className="mt-0.5">{availabilityStatus.reason}</p>
                </div>
              </div>
            ) : (
              <div className="p-3 bg-green-50 border border-green-200 rounded-xl text-xs text-[#16A34A] flex items-center gap-2 font-semibold">
                <CheckCircle2 size={15} />
                <span>Vehicle is available for {formatDurationLabel(scheduleValidation.durationHours)}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleContinueStep1}
              disabled={!scheduleValidation.valid || availabilityStatus.checking || !availabilityStatus.available}
              className="w-full py-3.5 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-heading font-bold text-sm rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Continue to Delivery & Points</span>
              <ChevronRight size={15} />
            </button>
          </div>
        )}

        {/* STEP 2: Delivery & Loyalty Points */}
        {currentStep === 2 && (
          <div className="space-y-6">
            <div>
              <span className="eyebrow-label block mb-1">STEP 02 / 04</span>
              <h2 className="font-heading font-bold text-xl text-[#0F172A]">
                Pickup Method & Loyalty Points
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setDeliveryOption("self")}
                className={`p-4 rounded-xl border text-left cursor-pointer ${
                  deliveryOption === "self" ? "border-[#2563EB] bg-blue-50/50" : "border-[#E2E8F0]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-heading font-bold text-sm text-[#0F172A]">Self Garage Pickup</span>
                  <span className="text-[11px] font-bold text-[#16A34A] bg-green-50 px-2 py-0.5 rounded">FREE</span>
                </div>
                <p className="text-xs text-[#64748B] mt-1.5">Collect at {shop.name} ({shop.address})</p>
              </button>

              <button
                type="button"
                onClick={() => setDeliveryOption("doorstep")}
                className={`p-4 rounded-xl border text-left cursor-pointer ${
                  deliveryOption === "doorstep" ? "border-[#2563EB] bg-blue-50/50" : "border-[#E2E8F0]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-heading font-bold text-sm text-[#0F172A]">Doorstep Area Delivery</span>
                  <span className="text-[11px] font-bold text-[#2563EB] bg-blue-50 px-2 py-0.5 rounded tabular-nums">
                    From +₹99
                  </span>
                </div>
                <p className="text-xs text-[#64748B] mt-1.5">Delivered to your hotel, villa, or transit hub</p>
              </button>
            </div>

            {deliveryOption === "doorstep" && (
              <div className="p-4 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] space-y-4">
                <span className="text-xs font-bold text-[#0F172A] flex items-center gap-1.5 uppercase tracking-wider">
                  <Truck size={14} className="text-[#2563EB]" /> Select Delivery Distance Zone
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {DELIVERY_ZONES.map((zone) => (
                    <button
                      type="button"
                      key={zone.id}
                      onClick={() => setDeliveryZoneId(zone.id)}
                      className={`p-3 rounded-xl border text-left cursor-pointer ${
                        deliveryZoneId === zone.id
                          ? "bg-white border-[#2563EB] shadow-xs"
                          : "bg-white/70 border-[#E2E8F0]"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-heading font-bold text-xs text-[#0F172A]">{zone.name}</span>
                        <span className="font-bold text-xs text-[#2563EB] tabular-nums">+{formatINR(zone.surcharge)}</span>
                      </div>
                      <p className="text-[11px] text-[#64748B] mt-0.5">{zone.distanceRange}</p>
                    </button>
                  ))}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="book-delivery-address" className="text-xs font-semibold text-[#0F172A] block">
                    Exact Delivery Address <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    id="book-delivery-address"
                    type="text"
                    required
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="e.g. Resort Name, Street, Landmark..."
                    className="w-full px-3 py-2.5 bg-white border border-[#E2E8F0] rounded-lg text-xs text-[#0F172A]"
                  />
                </div>
              </div>
            )}

            <div className="p-4 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Coins className="text-[#2563EB]" size={16} />
                  <span className="font-heading font-bold text-xs text-[#0F172A]">RideHub Loyalty Points</span>
                </div>
                <span className="text-xs font-bold text-[#0F172A] bg-white border border-[#E2E8F0] px-2.5 py-0.5 rounded tabular-nums">
                  Balance: {currentUser?.points || 0} pts
                </span>
              </div>
              <label htmlFor="book-use-points" className="flex items-center gap-2 pt-1 cursor-pointer">
                <input
                  id="book-use-points"
                  type="checkbox"
                  checked={usePoints}
                  disabled={!currentUser || currentUser.points <= 0}
                  onChange={(e) => setUsePoints(e.target.checked)}
                  className="accent-[#2563EB] w-4 h-4"
                />
                <span className="text-xs font-medium text-[#0F172A] tabular-nums">
                  Redeem points for up to 20% off base rental (max {formatINR(Math.floor(pricing.baseAmount * 0.2))})
                </span>
              </label>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                className="px-4 py-3 bg-white hover:bg-[#F8FAFC] text-[#0F172A] font-semibold text-xs rounded-xl border border-[#E2E8F0] cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleContinueStep2}
                className="flex-1 py-3 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-heading font-bold text-sm rounded-xl flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Continue to Rental Agreement</span>
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Digital Rental Agreement (Unchecked by Default!) */}
        {currentStep === 3 && (
          <div className="space-y-6">
            <div>
              <span className="eyebrow-label block mb-1">STEP 03 / 04</span>
              <h2 className="font-heading font-bold text-xl text-[#0F172A]">
                Digital Rental Agreement & Consent
              </h2>
            </div>

            <div className="p-4 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] text-xs space-y-2 font-mono text-[#64748B]">
              <div className="flex justify-between border-b border-[#E2E8F0] pb-2 font-bold text-[#0F172A]">
                <span>DIGITAL RENTAL CONTRACT</span>
                <span className="text-[#16A34A]">ESCROW PROTECTED</span>
              </div>
              <p><strong>Garage Partner:</strong> {shop.name} ({shop.address})</p>
              <p><strong>Renter:</strong> {currentUser?.name} ({currentUser?.phone})</p>
              <p><strong>Vehicle:</strong> {vehicle.model} ({vehicle.year})</p>
              <p><strong>Schedule:</strong> {formatDisplayDateTime(pickupAtIso)} → {formatDisplayDateTime(returnAtIso)}</p>
              <p><strong>Pickup Mode:</strong> {deliveryOption === "doorstep" ? `${selectedZone.name}: ${deliveryAddress}` : "Self Pickup at Garage"}</p>
              <p><strong>Pre-existing Notes:</strong> {vehicle.damageNotes}</p>
            </div>

            <div className="space-y-3">
              <label htmlFor="consent-terms" className="flex items-start gap-2.5 cursor-pointer bg-[#F8FAFC] p-3.5 rounded-xl border border-[#E2E8F0]">
                <input
                  id="consent-terms"
                  type="checkbox"
                  checked={agreementChecked}
                  onChange={(e) => setAgreementChecked(e.target.checked)}
                  className="accent-[#2563EB] w-4 h-4 mt-0.5"
                />
                <span className="text-xs font-medium text-[#0F172A]">
                  I acknowledge the RideHub Rental Terms, hold a valid Driving Licence, and accept the 100%/50%/0% cancellation tier rules.
                </span>
              </label>

              <label htmlFor="consent-gps" className="flex items-start gap-2.5 cursor-pointer bg-[#F8FAFC] p-3.5 rounded-xl border border-[#E2E8F0]">
                <input
                  id="consent-gps"
                  type="checkbox"
                  checked={gpsConsentChecked}
                  onChange={(e) => setGpsConsentChecked(e.target.checked)}
                  className="accent-[#2563EB] w-4 h-4 mt-0.5"
                />
                <span className="text-xs font-medium text-[#0F172A]">
                  I explicitly consent to safety telemetry & roadside assistance location monitoring during my active rental window.
                </span>
              </label>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setCurrentStep(2)}
                className="px-4 py-3 bg-white hover:bg-[#F8FAFC] text-[#0F172A] font-semibold text-xs rounded-xl border border-[#E2E8F0] cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                disabled={!agreementChecked || !gpsConsentChecked}
                onClick={handleContinueStep3}
                className="flex-1 py-3 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-heading font-bold text-sm rounded-xl flex items-center justify-center gap-2 cursor-pointer tabular-nums"
              >
                <span>Proceed to Payment ({formatINR(pricing.total)})</span>
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Payment Methods */}
        {currentStep === 4 && (
          <div className="space-y-6">
            <div>
              <span className="eyebrow-label block mb-1">STEP 04 / 04</span>
              <h2 className="font-heading font-bold text-xl text-[#172B45]">
                UPI Payment & Booking Confirmation
              </h2>
              <p className="text-xs text-[#64748B] mt-1">
                Server-verified checkout with idempotency protection.
              </p>
            </div>

            {/* Payment Flow Tabs */}
            <div className="space-y-4">
              <span className="text-xs font-bold text-[#0F172A] block">Choose Payment Flow:</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {[
                  { id: "upi_vpa" as const, label: "UPI ID (VPA)", icon: ShieldCheck, sub: "Enter your @bank handle" },
                  { id: "upi_qr" as const, label: "Scan UPI QR", icon: QrCode, sub: "Dynamic checkout QR" },
                  { id: "upi_intent" as const, label: "UPI App Intent", icon: Smartphone, sub: "GPay / PhonePe / Paytm" },
                ].map((opt) => {
                  const Icon = opt.icon;
                  return (
                    <button
                      type="button"
                      key={opt.id}
                      onClick={() => setPaymentMethod(opt.id)}
                      className={`p-3 rounded-xl border text-left cursor-pointer flex items-start gap-2.5 ${
                        paymentMethod === opt.id ? "border-[#2563EB] bg-blue-50/60" : "border-[#E2E8F0] bg-white"
                      }`}
                    >
                      <Icon size={16} className="text-[#2563EB] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-bold text-[#0F172A]">{opt.label}</p>
                        <p className="text-[11px] text-[#64748B]">{opt.sub}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {paymentMethod === "upi_vpa" && (
                <div className="p-4 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] space-y-2">
                  <label htmlFor="checkout-upi-vpa" className="text-xs font-bold text-[#0F172A] block">
                    Enter Valid UPI VPA <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    id="checkout-upi-vpa"
                    type="text"
                    value={upiVpa}
                    onChange={(e) => setUpiVpa(e.target.value)}
                    placeholder="e.g. aarav@okhdfcbank"
                    className="w-full px-3 py-2.5 bg-white border border-[#E2E8F0] rounded-lg text-xs font-mono text-[#0F172A]"
                  />
                  {upiVpa && !isValidUpiVpa(upiVpa) && (
                    <p className="text-[11px] text-[#DC2626]">
                      Invalid VPA format. Expected format like name@okhdfcbank.
                    </p>
                  )}
                </div>
              )}

              {paymentMethod === "upi_qr" && (
                <div className="p-4 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] flex flex-col sm:flex-row items-center gap-4 text-xs">
                  <div className="w-24 h-24 bg-white border border-[#E2E8F0] rounded-xl flex items-center justify-center shrink-0">
                    <QrCode size={56} className="text-[#0F172A]" />
                  </div>
                  <div className="space-y-1">
                    <p className="font-bold text-[#0F172A]">Sandbox UPI QR Ready ({formatINR(pricing.total)})</p>
                    <p className="text-[#64748B]">
                      Scan with any UPI app in sandbox mode, then click Confirm to verify payment status with our server.
                    </p>
                  </div>
                </div>
              )}

              {paymentMethod === "upi_intent" && (
                <div className="p-4 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] text-xs space-y-1">
                  <p className="font-bold text-[#0F172A]">UPI App Intent Authorization ({formatINR(pricing.total)})</p>
                  <p className="text-[#64748B]">
                    Simulates launching GPay / PhonePe / Paytm UPI intent in sandbox mode and awaits server confirmation.
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3 pb-6 sm:pb-0">
              <button
                type="button"
                onClick={() => setCurrentStep(3)}
                disabled={isProcessingPayment}
                className="px-4 py-3 bg-white hover:bg-[#F8FAFC] text-[#0F172A] font-semibold text-xs rounded-xl border border-[#E2E8F0] cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => void handlePayAndConfirm()}
                disabled={isProcessingPayment || isVpaInvalid}
                className="flex-1 py-3.5 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-heading font-bold text-sm sm:text-base rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer tabular-nums"
              >
                <CheckCircle2 size={18} />
                <span>
                  {isProcessingPayment
                    ? "Verifying Payment..."
                    : `Pay ${formatINR(pricing.total)} & Confirm Booking`}
                </span>
              </button>
            </div>
          </div>
        )}
              </div>
            </div>

            <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
              {PriceSummaryCard}
            </aside>
          </div>
        )}

        {/* STEP 5: Screen 15 & Screen 4 Server-Verified Confirmation Layout */}
        {currentStep === 5 && confirmedBooking && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-green-50 border-2 border-[#16A34A] flex items-center justify-center shrink-0">
                  <KeyRound size={24} className="text-[#16A34A]" />
                </div>
                <div>
                  <span className="verified-seal mb-1">
                    <CheckCircle2 size={12} />{" "}
                    {confirmedBooking.booking.status === "pending_partner_acceptance"
                      ? "PAYMENT VERIFIED · AWAITING PARTNER ACCEPTANCE"
                      : `RESERVATION CONFIRMED · #${confirmedBooking.booking.id}`}
                  </span>
                  <h2 className="font-heading font-bold text-xl text-[#172B45]">
                    {confirmedBooking.booking.status === "pending_partner_acceptance"
                      ? "Booking Sent to Garage Partner"
                      : "Your Vehicle is Ready for Pickup"}
                  </h2>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center gap-2 text-xs">
                  <span className="text-[#64748B]">Booking ID:</span>
                  <strong className="font-mono text-[#172B45]">{confirmedBooking.booking.id}</strong>
                  <button
                    type="button"
                    aria-label="Copy Booking ID"
                    onClick={() => void navigator.clipboard?.writeText(confirmedBooking.booking.id)}
                    className="text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer"
                  >
                    <Copy size={13} />
                  </button>
                </div>
                <span
                  className={
                    confirmedBooking.booking.status === "pending_partner_acceptance"
                      ? "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-[#D97706] border border-amber-200"
                      : "verified-seal"
                  }
                >
                  {confirmedBooking.booking.status === "pending_partner_acceptance"
                    ? "Pending Partner"
                    : "Confirmed"}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-8 space-y-6">
                {/* Booking Details */}
                <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-4">
                  <h3 className="font-heading font-bold text-base text-[#172B45]">Booking Details</h3>
                  <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                    <img
                      src={resolveVehicleImageSrc(vehicle.images[0], vehicle.model, vehicle.type)}
                      alt={vehicle.model}
                      onError={(e) => handleVehicleImgError(e, vehicle.model, vehicle.type)}
                      className="w-full sm:w-36 h-24 rounded-xl object-cover border border-[#E2E8F0] shrink-0"
                    />
                    <div className="space-y-1 text-xs">
                      <h4 className="font-heading font-bold text-lg text-[#172B45]">
                        {vehicle.model}
                      </h4>
                      <p className="text-[#64748B]">
                        {shop.name} · {shop.area}, {shop.city}
                      </p>
                      <p className="font-semibold text-[#172B45] tabular-nums pt-1">
                        {formatDisplayDateTime(confirmedBooking.booking.pickupAt)} →{" "}
                        {formatDisplayDateTime(confirmedBooking.booking.returnAt)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Payment Details */}
                <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-3 text-xs">
                  <h3 className="font-heading font-bold text-base text-[#172B45]">Payment Details</h3>
                  <div className="p-3.5 rounded-xl bg-green-50 border border-green-200 flex items-center justify-between">
                    <span className="font-bold text-[#15803D] flex items-center gap-1.5">
                      <CheckCircle2 size={15} /> Rental Payment Paid
                    </span>
                    <strong className="font-mono text-sm text-[#172B45]">
                      {formatINR(confirmedBooking.booking.total)}
                    </strong>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between">
                    <span className="text-[#475569]">
                      Refundable Security Deposit (Escrowed & Auto-Released on Return)
                    </span>
                    <strong className="font-mono text-[#16A34A]">
                      {formatINR(confirmedBooking.booking.deposit)}
                    </strong>
                  </div>
                  {confirmedBooking.sandboxMode && (
                    <p className="text-[11px] text-[#2563EB] font-medium flex items-center gap-1.5">
                      <Sparkles size={13} /> Processed via RideHub Payment Sandbox (no real charge).
                    </p>
                  )}
                </div>

                {/* Documents Row */}
                <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 font-bold text-[#172B45]">
                    <FileCheck2 size={16} className="text-[#2563EB]" />
                    <span>Identity & Driving Licence Status:</span>
                  </div>
                  <span className="verified-seal">{currentUser?.docsStatus || "Checked"}</span>
                </div>
              </div>

              {/* Right Column: Next Steps Timeline + Quick Actions matching Screen 15 */}
              <div className="lg:col-span-4 space-y-5">
                <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-4">
                  <h3 className="font-heading font-bold text-base text-[#172B45]">Next Steps</h3>
                  <ol className="space-y-4 text-xs">
                    {[
                      {
                        title: "Booking Confirmed",
                        desc: "Your vehicle slot & digital contract are locked.",
                        done: true,
                      },
                      {
                        title: "Pick Up Vehicle",
                        desc: `Arrive at ${shop.area} hub or await doorstep dispatch.`,
                      },
                      {
                        title: "Pre-Ride Walkaround Scan",
                        desc: "Log baseline photos before departing.",
                      },
                      {
                        title: "Return & Release Deposit",
                        desc: "Complete return check & unlock hotel coupons.",
                      },
                    ].map((st, idx) => (
                      <li key={st.title} className="flex items-start gap-3">
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                            st.done
                              ? "bg-[#2563EB] text-white"
                              : "bg-[#F0F6FF] border border-[#DCE6F5] text-[#64748B]"
                          }`}
                        >
                          {st.done ? "✓" : idx + 1}
                        </span>
                        <div>
                          <p className="font-bold text-[#172B45]">{st.title}</p>
                          <p className="text-[#64748B] mt-0.5">{st.desc}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-xs space-y-3">
                  <h3 className="font-heading font-bold text-sm text-[#172B45]">Quick Actions</h3>
                  <button
                    type="button"
                    onClick={() => navigate("/rides")}
                    className="w-full py-3 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-heading font-bold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>View My Rides & Active Meter</span>
                    <ChevronRight size={15} />
                  </button>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <Link
                      to={`/rides/${confirmedBooking.booking.id}/inspect/pickup`}
                      className="py-2 px-2.5 bg-[#F8FAFC] hover:bg-slate-100 border border-[#E2E8F0] rounded-xl font-semibold text-[#172B45] text-center"
                    >
                      Pickup Inspect
                    </Link>
                    <Link
                      to={`/shop/${shop.id}`}
                      className="py-2 px-2.5 bg-[#F8FAFC] hover:bg-slate-100 border border-[#E2E8F0] rounded-xl font-semibold text-[#172B45] text-center flex items-center justify-center gap-1"
                    >
                      <Phone size={12} /> Contact Hub
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
