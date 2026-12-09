import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { formatINR, formatDateTime, calculateRefund } from "../../utils/formatters";
import { Modal } from "../../components/ui/Modal";
import { EmptyState } from "../../components/ui/StateBlocks";
import { AccountHubLayout } from "../../components/common/AccountHubLayout";
import { useToast } from "../../components/ui/ToastProvider";
import confetti from "canvas-confetti";
import {
  Clock,
  PlusCircle,
  AlertTriangle,
  CheckCircle2,
  MapPin,
  Star,
  Gauge,
  Search,
  Layers,
  Calendar,
  XCircle,
  ChevronRight,
  Bike,
} from "lucide-react";

export const ActiveRidesPage: React.FC = () => {
  const { bookings, extendRide, cancelBooking, returnRide } = useApp();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [now, setNow] = useState<number>(() => Date.now());
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);

  const [isExtendModalOpen, setIsExtendModalOpen] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);

  const [extendChoice, setExtendChoice] = useState<number>(60);
  const [extendFeedback, setExtendFeedback] = useState<{
    success?: boolean;
    message?: string;
    blocked?: boolean;
    replacementModel?: string;
  } | null>(null);

  const [returnRating, setReturnRating] = useState(5);
  const [returnReview, setReturnReview] = useState("Clean vehicle and smooth handover.");
  const [submitting, setSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [groupFilter, setGroupFilter] = useState<"all" | "upcoming" | "past" | "cancelled">("all");
  const [historyOpenOverride, setHistoryOpenOverride] = useState<boolean | null>(null);

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const filterBySearch = (b: typeof bookings[number]) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      b.id.toLowerCase().includes(q) ||
      (b.vehicle?.model || "").toLowerCase().includes(q) ||
      (b.shop?.name || "").toLowerCase().includes(q) ||
      (b.shop?.area || "").toLowerCase().includes(q)
    );
  };

  const ongoingBookings = bookings.filter(
    (b) => ["active", "confirmed", "pending_partner_acceptance"].includes(b.status) && filterBySearch(b)
  );
  const completedBookings = bookings.filter((b) => b.status === "completed" && filterBySearch(b));
  const cancelledBookings = bookings.filter(
    (b) => ["cancelled", "rejected", "expired"].includes(b.status) && filterBySearch(b)
  );
  const pastBookings =
    groupFilter === "cancelled"
      ? cancelledBookings
      : groupFilter === "past"
        ? completedBookings
        : [...completedBookings, ...cancelledBookings];

  const currentBooking =
    ongoingBookings.find((b) => b.id === selectedBookingId) || ongoingBookings[0] || null;
  const activeVehicle = currentBooking?.vehicle || null;
  const activeShop = currentBooking?.shop || null;

  let timeLeftMs = 0;
  let totalDurationMs = 1;
  let isOverdue = false;
  let progressPercent = 0;

  if (currentBooking) {
    const pickupTime = new Date(currentBooking.pickupAt).getTime();
    const returnTime = new Date(currentBooking.returnAt).getTime();
    totalDurationMs = Math.max(returnTime - pickupTime, 1);
    timeLeftMs = returnTime - now;
    isOverdue = timeLeftMs < 0 && currentBooking.status === "active";
    const elapsed = Math.max(0, now - pickupTime);
    progressPercent = Math.min(Math.max(elapsed / totalDurationMs, 0), 1);
  }

  const formatCountdown = (ms: number) => {
    if (ms <= 0) return "00:00:00";
    const hours = Math.floor(ms / (1000 * 60 * 60));
    const mins = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
    const secs = Math.floor((ms % (1000 * 60)) / 1000);
    return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const needleAngle = -120 + progressPercent * 240;

  const handleConfirmExtension = async () => {
    if (!currentBooking || submitting) return;
    setSubmitting(true);
    setExtendFeedback(null);
    const res = await extendRide(currentBooking.id, extendChoice);
    setSubmitting(false);

    setExtendFeedback({
      success: res.success,
      message: res.message,
      blocked: res.blocked,
      replacementModel: res.replacementVehicle?.model,
    });

    if (res.success) {
      showToast(res.message, "success");
      confetti({ particleCount: 50, spread: 50, origin: { y: 0.6 } });
      setTimeout(() => {
        setIsExtendModalOpen(false);
        setExtendFeedback(null);
      }, 1200);
    }
  };

  const handleConfirmCancel = async () => {
    if (!currentBooking || submitting) return;
    setSubmitting(true);
    try {
      const res = await cancelBooking(currentBooking.id);
      setIsCancelModalOpen(false);
      showToast(
        `Booking cancelled. Refund of ${formatINR(res.refundAmount)} (${res.refundPercent}% rental + 100% deposit) initiated.`,
        "info"
      );
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Cancellation failed.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmReturn = async () => {
    if (!currentBooking || submitting) return;
    setSubmitting(true);
    try {
      const coupon = await returnRide(currentBooking.id, returnRating, returnReview);
      setIsReturnModalOpen(false);
      confetti({ particleCount: 80, spread: 70, origin: { y: 0.5 } });
      showToast(
        coupon ? `Ride completed! Unlocked hotel coupon ${coupon.code}.` : "Ride completed and deposit released.",
        "success"
      );
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Failed to complete return.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const refundPreview = currentBooking
    ? calculateRefund(
        currentBooking.bookedAt,
        currentBooking.pickupAt,
        currentBooking.total,
        currentBooking.deposit
      )
    : null;

  return (
    <AccountHubLayout
      title="My Rides"
      accentWord="Rides"
      subtitle="Track, manage and review your rides, all in one place."
      rightBadge={
        ongoingBookings.length > 0 ? (
          <span className="verified-seal">
            <CheckCircle2 size={13} /> {ongoingBookings.length} Active / Upcoming
          </span>
        ) : undefined
      }
    >
      <div className="space-y-5">
        {/* Filter Tabs & Search Header matching Reference Design */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-2.5 sm:px-4 shadow-[0_12px_34px_rgba(15,23,42,0.07)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="w-full lg:flex-1 flex flex-wrap items-center justify-between lg:justify-start lg:gap-4 xl:gap-6 lg:pr-4 gap-1.5">
            {[
              { id: "all" as const, label: "All Rides", icon: Layers, count: ongoingBookings.length + completedBookings.length + cancelledBookings.length },
              { id: "upcoming" as const, label: "Upcoming", icon: Calendar, count: ongoingBookings.length },
              { id: "past" as const, label: "Past", icon: CheckCircle2, count: completedBookings.length },
              { id: "cancelled" as const, label: "Cancelled", icon: XCircle, count: cancelledBookings.length },
            ].map((tab) => {
              const TabIcon = tab.icon;
              const active = groupFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setGroupFilter(tab.id)}
                  className={`px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                    active
                      ? "bg-[#2563EB] text-white shadow-[0_6px_16px_rgba(37,99,235,0.28)]"
                      : "bg-transparent text-[#172B45] hover:bg-[#F0F6FF]"
                  }`}
                >
                  <TabIcon size={13} className={active ? "text-white" : "text-[#52677F]"} />
                  <span>{tab.label}</span>
                  <span className="text-[11px] opacity-85 tabular-nums">({tab.count})</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 lg:border-l lg:border-[#E2E8F0] lg:pl-4 shrink-0">
            <div className="relative w-full lg:w-72 xl:w-80">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#52677F]" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search model, hub, or booking ID..."
                className="w-full pl-9 pr-4 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-full text-xs text-[#172B45] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#2563EB] focus:bg-white transition-colors"
              />
            </div>
          </div>
        </div>

      {/* Booking Selector Pills if multiple ongoing */}
      {ongoingBookings.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {ongoingBookings.map((b) => (
            <button
              type="button"
              key={b.id}
              onClick={() => setSelectedBookingId(b.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                currentBooking?.id === b.id
                  ? "bg-[#2563EB] text-white border-[#2563EB]"
                  : "bg-white text-[#0F172A] border-[#E2E8F0]"
              }`}
            >
              {b.vehicle?.model || b.id} ({b.status})
            </button>
          ))}
        </div>
      )}

      {groupFilter === "all" || groupFilter === "upcoming" ? (
        currentBooking ? (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden">
          <div className="bg-[#F8FAFC] p-4 sm:p-5 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="bg-[#0F172A] text-white text-[10px] font-bold px-2.5 py-0.5 rounded uppercase tracking-wider">
                {currentBooking.status.replace(/_/g, " ")}
              </span>
              <span className="text-xs font-semibold text-[#0F172A] font-mono">
                #{currentBooking.id}
              </span>
            </div>
            <div className="text-xs text-[#64748B]">
              Partner: <strong className="text-[#0F172A]">{activeShop?.name || "Verified Hub"}</strong>
            </div>
          </div>

          <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Radial Gauge + Clean Non-Overlapping Label Below */}
            <div className="lg:col-span-5 flex flex-col items-center justify-center p-6 bg-[#F8FAFC] rounded-2xl border border-[#E2E8F0] space-y-3">
              <div className="w-56 h-40 flex items-center justify-center select-none">
                <svg className="w-full h-full" viewBox="0 0 240 180" aria-hidden="true">
                  <path
                    d="M 45 150 A 84 84 0 1 1 195 150"
                    fill="none"
                    stroke="#E2E8F0"
                    strokeWidth="14"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 45 150 A 84 84 0 1 1 195 150"
                    fill="none"
                    stroke={isOverdue ? "#DC2626" : "#2563EB"}
                    strokeWidth="14"
                    strokeLinecap="round"
                    strokeDasharray="377"
                    strokeDashoffset={`${377 * (1 - progressPercent)}`}
                  />
                  <circle cx="120" cy="105" r="9" fill="#0F172A" />
                  <circle cx="120" cy="105" r="3.5" fill="#FFFFFF" />
                  <line
                    x1="120"
                    y1="105"
                    x2="120"
                    y2="40"
                    stroke="#0F172A"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    transform={`rotate(${needleAngle} 120 105)`}
                  />
                </svg>
              </div>

              <div className="text-center space-y-1">
                <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-widest block">
                  {isOverdue ? "RENTAL OVERDUE" : "TIME REMAINING"}
                </span>
                <p className="font-heading font-extrabold text-2xl text-[#0F172A] tabular-nums">
                  {formatCountdown(timeLeftMs)}
                </p>
                <p className="text-xs text-[#64748B] tabular-nums">
                  Deadline: {formatDateTime(currentBooking.returnAt)}
                </p>
              </div>

              {isOverdue && (
                <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-[#DC2626] flex items-center gap-2">
                  <AlertTriangle size={15} className="shrink-0" />
                  <span>Return window elapsed. Extend now to avoid late fees.</span>
                </div>
              )}
            </div>

            {/* Details & Actions */}
            <div className="lg:col-span-7 space-y-5">
              <div>
                <span className="eyebrow-label block mb-1">
                  RESERVED {activeVehicle?.type ? activeVehicle.type.toUpperCase() : "VEHICLE"}
                </span>
                <h2 className="font-heading font-bold text-2xl text-[#0F172A]">
                  {activeVehicle?.model || "Vehicle"}
                </h2>
                <p className="text-xs text-[#64748B] mt-1 flex items-center gap-1.5">
                  <MapPin size={13} className="text-[#2563EB]" />
                  <span>{activeShop?.address || "Hub Pickup"}</span>
                </p>
              </div>

              <div className="p-4 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] space-y-2 text-xs">
                <div className="flex justify-between text-[#64748B]">
                  <span>Pick-up Scheduled:</span>
                  <strong className="text-[#0F172A] tabular-nums">{formatDateTime(currentBooking.pickupAt)}</strong>
                </div>
                <div className="flex justify-between text-[#64748B]">
                  <span>Security Deposit Held:</span>
                  <strong className="text-[#16A34A] tabular-nums">{formatINR(currentBooking.deposit)} (Escrow)</strong>
                </div>
                <div className="flex justify-between text-[#64748B]">
                  <span>Total Paid:</span>
                  <strong className="text-[#0F172A] tabular-nums">{formatINR(currentBooking.total)}</strong>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {["confirmed", "active"].includes(currentBooking.status) && (
                  <button
                    type="button"
                    onClick={() => setIsExtendModalOpen(true)}
                    className="px-4 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-heading font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    <PlusCircle size={15} />
                    <span>Extend Ride</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => navigate(`/rides/${currentBooking.id}/inspect/pickup`)}
                  className="px-4 py-2.5 bg-green-50 hover:bg-green-100 text-[#16A34A] border border-green-200 font-heading font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  <Gauge size={15} />
                  <span>Pickup AI Scan</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate(`/rides/${currentBooking.id}/inspect/return`)}
                  className="px-4 py-2.5 bg-blue-50 hover:bg-blue-100 text-[#2563EB] border border-blue-200 font-heading font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  <Gauge size={15} />
                  <span>Return AI Scan</span>
                </button>

                {currentBooking.status === "active" && (
                  <button
                    type="button"
                    onClick={() => setIsReturnModalOpen(true)}
                    className="px-4 py-2.5 bg-[#0F172A] hover:bg-slate-800 text-white font-heading font-semibold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 size={15} />
                    <span>Complete Return</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setIsCancelModalOpen(true)}
                  className="px-3.5 py-2.5 bg-white hover:bg-red-50 text-[#DC2626] border border-red-200 font-semibold text-xs rounded-xl cursor-pointer"
                >
                  Cancel & Refund Policy
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <EmptyState
          variant="scenic"
          scenicImage="/images/empty-road-scenic.jpg"
          icon={<Bike size={22} />}
          title="No Active or Upcoming Rides"
          description="You haven't booked any rides yet. Explore verified vehicles across Goa, Dehradun, and Bengaluru."
          actionLabel="Explore Available Fleet"
          onAction={() => navigate("/explore")}
        />
        )
      ) : null}

      {/* History (Elevated Interactive Card Panel matching Reference Design) */}
      {(groupFilter === "all" || groupFilter === "past" || groupFilter === "cancelled") && (() => {
        const isHistoryExpanded = historyOpenOverride ?? pastBookings.length > 0;
        return (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:px-6 shadow-[0_6px_22px_rgba(15,23,42,0.05)] space-y-4">
            <button
              type="button"
              onClick={() => setHistoryOpenOverride(!isHistoryExpanded)}
              aria-expanded={isHistoryExpanded}
              className="w-full flex items-center justify-between gap-3 text-left cursor-pointer group"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-[#172B45] flex items-center justify-center shrink-0">
                  <Clock size={18} />
                </div>
                <div className="min-w-0">
                  <h2 className="font-heading font-bold text-base text-[#172B45]">
                    {groupFilter === "cancelled"
                      ? `Cancelled Rides (${cancelledBookings.length})`
                      : groupFilter === "past"
                        ? `Past Completed Rides (${completedBookings.length})`
                        : `Past & Cancelled Bookings (${pastBookings.length})`}
                  </h2>
                  {pastBookings.length === 0 && (
                    <p className="text-xs text-[#64748B] mt-0.5">
                      No completed or cancelled rides yet.
                    </p>
                  )}
                </div>
              </div>
              <ChevronRight
                size={17}
                className={`text-[#64748B] group-hover:text-[#172B45] shrink-0 transition-transform duration-200 ${
                  isHistoryExpanded ? "rotate-90" : ""
                }`}
              />
            </button>

            {isHistoryExpanded && pastBookings.length === 0 && (
              <div className="pt-3 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#52677F]">
                <p>
                  Completed rides, digital deposit release receipts, and cancellation refund breakdowns are archived here automatically.
                </p>
                <button
                  type="button"
                  onClick={() => navigate("/explore")}
                  className="text-[#2563EB] hover:text-[#1D4ED8] font-semibold shrink-0 cursor-pointer"
                >
                  Browse Vehicles
                </button>
              </div>
            )}

            {isHistoryExpanded && pastBookings.length > 0 && (
              <div className="space-y-3 pt-2 border-t border-[#E2E8F0]">
                {pastBookings.map((b) => (
                  <div
                    key={b.id}
                    className="bg-[#F8FBFF] rounded-xl p-4 border border-[#D4E1F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <h3 className="font-heading font-bold text-sm text-[#0F172A]">
                        {b.vehicle?.model || "Vehicle"} · <span className="font-mono text-xs text-[#64748B]">{b.id}</span>
                      </h3>
                      <p className="text-xs text-[#64748B] tabular-nums">
                        {formatDateTime(b.pickupAt)} · Paid {formatINR(b.total)} ·{" "}
                        <span className="uppercase font-semibold">{b.status}</span>
                      </p>
                    </div>
                    <div className="text-xs sm:text-right">
                      {b.status === "cancelled" && typeof b.refundAmount === "number" ? (
                        <span className="text-[#2563EB] font-semibold tabular-nums">
                          Refunded {formatINR(b.refundAmount)} ({b.refundPercentage}%)
                        </span>
                      ) : (
                        <span className="text-[#16A34A] font-semibold tabular-nums">
                          Deposit {formatINR(b.deposit)} Released
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {/* Extend Modal */}
      <Modal
        isOpen={isExtendModalOpen && Boolean(currentBooking)}
        onClose={() => {
          setIsExtendModalOpen(false);
          setExtendFeedback(null);
        }}
        title="Extend Ride Duration"
        subtitle="Checked automatically against upcoming reservations"
      >
        {currentBooking && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: "+1 Hour", mins: 60 },
                { label: "+2 Hours", mins: 120 },
                { label: "+4 Hours", mins: 240 },
              ].map((opt) => (
                <button
                  type="button"
                  key={opt.mins}
                  onClick={() => setExtendChoice(opt.mins)}
                  className={`py-2.5 rounded-lg font-semibold border cursor-pointer ${
                    extendChoice === opt.mins
                      ? "bg-[#2563EB] text-white border-[#2563EB]"
                      : "bg-[#F8FAFC] text-[#0F172A] border-[#E2E8F0]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {activeVehicle && (
              <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] flex justify-between">
                <span className="text-[#64748B]">Extension Rate (capped at daily rate):</span>
                <strong className="text-[#0F172A] tabular-nums">
                  {formatINR(
                    Math.min(
                      Math.round((extendChoice / 60) * activeVehicle.pricePerHour),
                      activeVehicle.pricePerDay
                    )
                  )}
                </strong>
              </div>
            )}

            {extendFeedback && (
              <div
                role="alert"
                className={`p-3 rounded-xl border ${
                  extendFeedback.success
                    ? "bg-green-50 border-green-200 text-[#16A34A]"
                    : "bg-red-50 border-red-200 text-[#DC2626]"
                }`}
              >
                <p>{extendFeedback.message}</p>
                {extendFeedback.replacementModel && (
                  <p className="mt-1 font-semibold">Suggested alternative: {extendFeedback.replacementModel}</p>
                )}
              </div>
            )}

            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleConfirmExtension()}
              className="w-full py-3 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 text-white font-bold rounded-xl cursor-pointer"
            >
              {submitting ? "Checking Schedule & Extending..." : "Confirm & Extend Ride"}
            </button>
          </div>
        )}
      </Modal>

      {/* Return Modal */}
      <Modal
        isOpen={isReturnModalOpen && Boolean(currentBooking)}
        onClose={() => setIsReturnModalOpen(false)}
        title="Confirm Vehicle Return"
        subtitle="Complete ride and release escrow security deposit"
      >
        {currentBooking && (
          <div className="space-y-4 text-xs">
            <p className="text-[#64748B]">
              Upon operator confirmation, your refundable deposit of{" "}
              <strong className="text-[#16A34A] tabular-nums">{formatINR(currentBooking.deposit)}</strong> will be released.
            </p>

            <div>
              <span className="font-semibold text-[#0F172A] block mb-1.5">Rate your rental experience:</span>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    type="button"
                    key={star}
                    aria-label={`Rate ${star} stars`}
                    onClick={() => setReturnRating(star)}
                    className="p-1 cursor-pointer"
                  >
                    <Star
                      size={20}
                      className={star <= returnRating ? "text-amber-400 fill-amber-400" : "text-slate-300"}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="return-review-input" className="font-semibold text-[#0F172A] block mb-1">
                Review Comment
              </label>
              <textarea
                id="return-review-input"
                value={returnReview}
                onChange={(e) => setReturnReview(e.target.value)}
                rows={2}
                className="w-full p-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-xs text-[#0F172A]"
              />
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleConfirmReturn()}
              className="w-full py-3 bg-[#0F172A] hover:bg-slate-800 disabled:opacity-50 text-white font-bold rounded-xl cursor-pointer"
            >
              {submitting ? "Completing..." : "Complete Return & Release Deposit"}
            </button>
          </div>
        )}
      </Modal>

      {/* Cancel Modal */}
      <Modal
        isOpen={isCancelModalOpen && Boolean(currentBooking)}
        onClose={() => setIsCancelModalOpen(false)}
        title="Cancellation & Refund Matrix"
        subtitle="Transparent refund calculation before confirmation"
      >
        {currentBooking && refundPreview && (
          <div className="space-y-4 text-xs">
            <div className="p-3.5 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] space-y-1.5 text-[#64748B]">
              <p>• <strong>100% Rental Refund:</strong> Cancelled within first 25% of lead time.</p>
              <p>• <strong>50% Rental Refund:</strong> Cancelled within 50% of lead time.</p>
              <p>• <strong>0% Rental Refund:</strong> After 50% of lead time.</p>
              <p className="text-[#16A34A] font-semibold">• Security Deposit: Always 100% refunded.</p>
            </div>

            <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl space-y-1">
              <p className="font-bold text-[#0F172A]">{refundPreview.tierLabel}</p>
              <p className="text-[#2563EB] font-bold text-sm tabular-nums">
                Estimated Total Refund: {formatINR(refundPreview.totalRefund)}
              </p>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleConfirmCancel()}
              className="w-full py-3 bg-[#DC2626] hover:bg-red-700 disabled:opacity-50 text-white font-bold rounded-xl cursor-pointer"
            >
              {submitting ? "Cancelling..." : "Confirm Booking Cancellation"}
            </button>
          </div>
        )}
      </Modal>
      </div>
    </AccountHubLayout>
  );
};
