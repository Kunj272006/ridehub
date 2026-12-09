import React, { useState, useEffect, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { apiRequest, ApiError } from "../../api/client";
import {
  fetchAiInsights,
  fetchAiPriceRecommendations,
  fetchAiReviewAnalysis,
  PriceRecommendation,
} from "../../api/ai";
import { ShopkeeperInsight } from "../../types/ai";
import { Booking, Shop, Vehicle, VehicleType } from "../../types";
import { formatINR, formatDateTime } from "../../utils/formatters";
import { pluralize } from "../../utils/dateUtils";
import { handleVehicleImgError, resolveVehicleImageSrc } from "../../utils/vehicleMedia";
import { Modal, ConfirmDialog } from "../../components/ui/Modal";
import { EmptyState, ErrorState } from "../../components/ui/StateBlocks";
import { PageBanner } from "../../components/common/PageBanner";
import { useToast } from "../../components/ui/ToastProvider";
import { ShopkeeperFleetMap } from "../../components/gps/ShopkeeperFleetMap";
import {
  LayoutDashboard,
  Bike,
  Clock,
  Sparkles,
  MapPin,
  ShieldCheck,
  Plus,
  Edit3,
  Trash2,
  Wrench,
  CheckCircle2,
  XCircle,
  KeyRound,
  Flag,
  RefreshCw,
  Loader2,
  AlertTriangle,
  Star,
  TrendingUp,
  FileSearch,
} from "lucide-react";

interface PartnerOverviewResponse {
  shop: Shop;
  metrics: {
    totalFleet: number;
    availableVehicles: number;
    maintenanceVehicles: number;
    activeRentals: number;
    confirmedBookings: number;
    pendingRequests: number;
    completedBookings: number;
    totalRevenue: number;
    todayRevenue: number;
    utilizationPercent: number;
    openDisputes: number;
    trialDaysRemaining: number;
  };
  vehicles: Vehicle[];
}

type DashboardTab =
  | "overview"
  | "vehicles"
  | "bookings"
  | "pricing"
  | "insights"
  | "trust"
  | "fleet";

interface VehicleFormState {
  type: VehicleType;
  model: string;
  brand: string;
  year: string;
  regNumber: string;
  fuel: string;
  mileage: string;
  transmission: string;
  condition: "Mint" | "Good" | "Fair";
  damageNotes: string;
  accessories: string;
  imageUrl: string;
  pricePerHour: string;
  pricePerDay: string;
  deposit: string;
  dynamicPriceTag: string;
  available: boolean;
  maintenanceMode: boolean;
}

const DEFAULT_FORM: VehicleFormState = {
  type: "scooty",
  model: "",
  brand: "",
  year: String(new Date().getFullYear()),
  regNumber: "",
  fuel: "Petrol",
  mileage: "48 km/l",
  transmission: "Automatic (Gearless)",
  condition: "Mint",
  damageNotes: "Zero scratches. Serviced and ready for pickup.",
  accessories: "2 ISI Helmets, Phone Mount",
  imageUrl: "/vehicles/activa-6g.jpg",
  pricePerHour: "99",
  pricePerDay: "499",
  deposit: "1500",
  dynamicPriceTag: "",
  available: true,
  maintenanceMode: false,
};

export const ShopkeeperDashboard: React.FC = () => {
  const { refreshCatalog } = useApp();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  // Derive active tab directly from route path to avoid setState-in-effect loops
  const pathname = location.pathname;
  const activeTab: DashboardTab = pathname.startsWith("/dashboard/vehicles")
    ? "vehicles"
    : pathname.startsWith("/dashboard/bookings")
      ? "bookings"
      : pathname.startsWith("/dashboard/pricing")
        ? "pricing"
        : pathname.startsWith("/dashboard/insights")
          ? "insights"
          : pathname.startsWith("/dashboard/trust")
            ? "trust"
            : pathname.startsWith("/dashboard/fleet")
              ? "fleet"
              : "overview";

  const [overview, setOverview] = useState<PartnerOverviewResponse | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Add / Edit vehicle modal state
  const [vehicleModalOpen, setVehicleModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [vehicleForm, setVehicleForm] = useState<VehicleFormState>(DEFAULT_FORM);
  const [savingVehicle, setSavingVehicle] = useState(false);

  // Delete confirmation dialog state
  const [deleteTarget, setDeleteTarget] = useState<Vehicle | null>(null);

  // Booking reject reason modal state
  const [rejectTarget, setRejectTarget] = useState<Booking | null>(null);
  const [rejectReason, setRejectReason] = useState("Vehicle scheduled for inspection maintenance.");

  // AI state (strictly server-backed, honest unavailability on 503)
  const [aiInsights, setAiInsights] = useState<ShopkeeperInsight[]>([]);
  const [aiInsightsModel, setAiInsightsModel] = useState<string | null>(null);
  const [aiInsightsError, setAiInsightsError] = useState<string | null>(null);
  const [aiInsightsLoading, setAiInsightsLoading] = useState(false);

  const [priceRecs, setPriceRecs] = useState<PriceRecommendation[]>([]);
  const [priceRecsModel, setPriceRecsModel] = useState<string | null>(null);
  const [priceRecsError, setPriceRecsError] = useState<string | null>(null);
  const [priceRecsLoading, setPriceRecsLoading] = useState(false);

  const [reviewSummary, setReviewSummary] = useState<{
    sentiment?: string;
    summary: string;
    strengths: string[];
    improvements: string[];
    model?: string;
    reviewCount: number;
  } | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewLoading, setReviewLoading] = useState(false);

  const loadPartnerData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, bk] = await Promise.all([
        apiRequest<PartnerOverviewResponse>("/api/partner/overview"),
        apiRequest<{ bookings: Booking[] }>("/api/partner/bookings"),
      ]);
      setOverview(ov);
      setBookings(bk.bookings || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load partner dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPartnerData();
  }, [loadPartnerData]);

  const navigateTab = (tab: DashboardTab) => {
    const map: Record<DashboardTab, string> = {
      overview: "/dashboard",
      vehicles: "/dashboard/vehicles",
      bookings: "/dashboard/bookings",
      pricing: "/dashboard/pricing",
      insights: "/dashboard/insights",
      trust: "/dashboard/trust",
      fleet: "/dashboard/fleet",
    };
    navigate(map[tab]);
  };

  const openAddVehicle = () => {
    setEditingVehicle(null);
    setVehicleForm(DEFAULT_FORM);
    setVehicleModalOpen(true);
  };

  const openEditVehicle = (v: Vehicle) => {
    setEditingVehicle(v);
    setVehicleForm({
      type: v.type,
      model: v.model,
      brand: v.brand,
      year: String(v.year),
      regNumber: v.regNumber || "",
      fuel: v.fuel,
      mileage: v.mileage,
      transmission: v.transmission,
      condition: v.condition,
      damageNotes: v.damageNotes,
      accessories: v.accessories.join(", "),
      imageUrl: v.images?.[0] || "/vehicles/activa-6g.jpg",
      pricePerHour: String(v.pricePerHour),
      pricePerDay: String(v.pricePerDay),
      deposit: String(v.deposit),
      dynamicPriceTag: v.dynamicPriceTag || "",
      available: v.available,
      maintenanceMode: Boolean(v.maintenanceMode),
    });
    setVehicleModalOpen(true);
  };

  const handleSaveVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    const hourRate = Number(vehicleForm.pricePerHour);
    const dayRate = Number(vehicleForm.pricePerDay);
    const dep = Number(vehicleForm.deposit);
    const yr = Number(vehicleForm.year);

    if (!Number.isFinite(hourRate) || hourRate <= 0 || !Number.isFinite(dayRate) || dayRate < hourRate) {
      showToast("Daily rate must be at least equal to a valid positive hourly rate.", "error");
      return;
    }

    setSavingVehicle(true);
    try {
      const payload = {
        type: vehicleForm.type,
        model: vehicleForm.model.trim(),
        brand: vehicleForm.brand.trim(),
        year: Number.isFinite(yr) ? yr : new Date().getFullYear(),
        regNumber: vehicleForm.regNumber.trim() || undefined,
        fuel: vehicleForm.fuel.trim(),
        mileage: vehicleForm.mileage.trim(),
        transmission: vehicleForm.transmission.trim(),
        condition: vehicleForm.condition,
        damageNotes: vehicleForm.damageNotes.trim(),
        accessories: vehicleForm.accessories
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        imageUrl: vehicleForm.imageUrl.trim() || undefined,
        pricePerHour: hourRate,
        pricePerDay: dayRate,
        deposit: Number.isFinite(dep) && dep >= 0 ? dep : 1500,
        dynamicPriceTag: vehicleForm.dynamicPriceTag.trim() || undefined,
        ...(editingVehicle
          ? { available: vehicleForm.available, maintenanceMode: vehicleForm.maintenanceMode }
          : {}),
      };

      if (editingVehicle) {
        await apiRequest(`/api/partner/vehicles/${editingVehicle.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        showToast(`${vehicleForm.model} updated in fleet catalog.`, "success");
      } else {
        await apiRequest("/api/partner/vehicles", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        showToast(`${vehicleForm.model} added to live fleet.`, "success");
      }

      setVehicleModalOpen(false);
      await Promise.all([loadPartnerData(), refreshCatalog()]);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Could not save vehicle.", "error");
    } finally {
      setSavingVehicle(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await apiRequest(`/api/partner/vehicles/${deleteTarget.id}`, { method: "DELETE" });
      showToast(`${deleteTarget.model} removed from fleet.`, "success");
      setDeleteTarget(null);
      await Promise.all([loadPartnerData(), refreshCatalog()]);
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Unable to remove vehicle with active bookings.",
        "error"
      );
      setDeleteTarget(null);
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleMaintenance = async (v: Vehicle) => {
    setBusyId(v.id);
    const nextMaint = !v.maintenanceMode;
    try {
      await apiRequest(`/api/partner/vehicles/${v.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          maintenanceMode: nextMaint,
          available: !nextMaint,
        }),
      });
      showToast(
        nextMaint ? `${v.model} placed in maintenance.` : `${v.model} returned to active inventory.`,
        "info"
      );
      await Promise.all([loadPartnerData(), refreshCatalog()]);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Failed to update vehicle availability.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleBookingTransition = async (
    bookingId: string,
    action: "accept" | "reject" | "handover" | "complete",
    reason?: string
  ) => {
    setBusyId(bookingId);
    try {
      await apiRequest(`/api/partner/bookings/${bookingId}/${action}`, {
        method: "POST",
        body: JSON.stringify(action === "reject" ? { reason } : {}),
      });
      showToast(`Booking #${bookingId} marked as ${action}.`, "success");
      setRejectTarget(null);
      await Promise.all([loadPartnerData(), refreshCatalog()]);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : `Failed to ${action} booking.`, "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleRunAiPricing = async () => {
    setPriceRecsLoading(true);
    setPriceRecsError(null);
    try {
      const res = await fetchAiPriceRecommendations();
      setPriceRecs(res.recommendations || []);
      setPriceRecsModel(res.model || null);
    } catch (err: unknown) {
      setPriceRecs([]);
      setPriceRecsModel(null);
      if (err instanceof ApiError && (err.status === 503 || err.code === "AI_UNAVAILABLE")) {
        setPriceRecsError(err.message);
      } else {
        setPriceRecsError(err instanceof Error ? err.message : "Failed to query pricing AI.");
      }
    } finally {
      setPriceRecsLoading(false);
    }
  };

  const handleApplyRecommendedRate = async (rec: PriceRecommendation) => {
    setBusyId(rec.vehicleId);
    try {
      await apiRequest(`/api/partner/vehicles/${rec.vehicleId}`, {
        method: "PATCH",
        body: JSON.stringify({
          pricePerDay: rec.suggestedDailyRate,
          pricePerHour: rec.suggestedHourlyRate,
          dynamicPriceTag: rec.reasonTag,
        }),
      });
      showToast(`Updated ${rec.model} to ${formatINR(rec.suggestedDailyRate)}/day.`, "success");
      await Promise.all([loadPartnerData(), refreshCatalog()]);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Failed to apply pricing recommendation.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleRunInsights = async () => {
    if (!overview?.shop.id) return;
    setAiInsightsLoading(true);
    setAiInsightsError(null);
    try {
      const res = await fetchAiInsights(overview.shop.id);
      setAiInsights(res.insights || []);
      setAiInsightsModel(res.model || null);
    } catch (err: unknown) {
      setAiInsights([]);
      setAiInsightsModel(null);
      setAiInsightsError(err instanceof Error ? err.message : "AI insights unavailable.");
    } finally {
      setAiInsightsLoading(false);
    }
  };

  const handleRunReviewAnalysis = async () => {
    setReviewLoading(true);
    setReviewError(null);
    try {
      const res = await fetchAiReviewAnalysis();
      setReviewSummary(res);
    } catch (err: unknown) {
      setReviewSummary(null);
      setReviewError(err instanceof Error ? err.message : "AI review analysis unavailable.");
    } finally {
      setReviewLoading(false);
    }
  };

  if (loading && !overview) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 flex flex-col items-center justify-center gap-3 text-[#64748B]">
        <Loader2 size={32} className="animate-spin text-[#2563EB]" />
        <p className="text-sm font-medium">Loading authenticated partner workspace...</p>
      </div>
    );
  }

  if (error || !overview) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <ErrorState
          title="Partner Desk Unavailable"
          message={error || "Could not load your garage overview."}
          onRetry={() => void loadPartnerData()}
        />
      </div>
    );
  }

  const { shop, metrics, vehicles } = overview;

  const tabs: Array<{ id: DashboardTab; label: string; icon: React.ComponentType<{ size?: number }> }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "vehicles", label: `Fleet (${vehicles.length})`, icon: Bike },
    { id: "bookings", label: `Bookings (${bookings.length})`, icon: Clock },
    { id: "pricing", label: "AI Dynamic Pricing", icon: TrendingUp },
    { id: "insights", label: "Gemini AI Lab", icon: Sparkles },
    { id: "trust", label: "Trust Audit", icon: ShieldCheck },
    { id: "fleet", label: "Live Telemetry Map", icon: MapPin },
  ];

  return (
    <div className="pb-16 space-y-6">
      <PageBanner
        eyebrow="HubX Verified Partner Control Desk"
        title={shop.name}
        subtitle={`${shop.area}, ${shop.city} · ${
          metrics.trialDaysRemaining > 0
            ? `${metrics.trialDaysRemaining}d trial remaining`
            : `${shop.plan?.name || "Active"} Plan`
        }`}
        rightBadge={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void loadPartnerData()}
              className="px-4 py-2 bg-white/15 hover:bg-white/25 border border-white/25 backdrop-blur-md rounded-full text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh
            </button>
            <button
              type="button"
              onClick={openAddVehicle}
              className="px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-full text-xs font-bold flex items-center gap-1.5 shadow-[0_6px_16px_rgba(37,99,235,0.34)] cursor-pointer transition-colors"
            >
              <Plus size={15} /> Add Vehicle
            </button>
          </div>
        }
      />

      <div className="-mt-8 relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">

      {/* Horizontal Scrollable Sub-Nav */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => navigateTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? "bg-[#2563EB] text-white shadow-xs"
                  : "bg-white border border-[#E2E8F0] text-[#64748B] hover:text-[#0F172A]"
              }`}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-xs">
              <p className="text-xs font-medium text-[#64748B]">Total Fleet Units</p>
              <p className="font-heading font-bold text-2xl text-[#0F172A] mt-2">
                {pluralize(metrics.totalFleet, "unit")}
              </p>
              <p className="text-[11px] text-[#16A34A] font-medium mt-1">
                {metrics.availableVehicles} available • {metrics.maintenanceVehicles} in service
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-xs">
              <p className="text-xs font-medium text-[#64748B]">Live Operations</p>
              <p className="font-heading font-bold text-2xl text-[#0F172A] mt-2">
                {metrics.activeRentals} active
              </p>
              <p className="text-[11px] text-[#64748B] mt-1">
                {metrics.confirmedBookings} confirmed • {metrics.pendingRequests} awaiting acceptance
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-xs">
              <p className="text-xs font-medium text-[#64748B]">Verified Rental Revenue</p>
              <p className="font-mono font-bold text-2xl text-[#0F172A] mt-2">
                {formatINR(metrics.totalRevenue)}
              </p>
              <p className="text-[11px] text-[#64748B] mt-1">
                {formatINR(metrics.todayRevenue)} booked today
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-xs">
              <p className="text-xs font-medium text-[#64748B]">Fleet Utilization</p>
              <p className="font-mono font-bold text-2xl text-[#2563EB] mt-2">
                {metrics.utilizationPercent}%
              </p>
              <p className="text-[11px] text-[#64748B] mt-1">
                {metrics.completedBookings} completed • {metrics.openDisputes} open disputes
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-heading font-bold text-base text-[#0F172A]">
                  Recent Booking Activity
                </h2>
                <button
                  type="button"
                  onClick={() => navigateTab("bookings")}
                  className="text-xs font-bold text-[#2563EB] hover:underline cursor-pointer"
                >
                  Manage All →
                </button>
              </div>
              {bookings.length === 0 ? (
                <p className="text-xs text-[#64748B] py-4">No bookings logged yet for this hub.</p>
              ) : (
                <div className="space-y-2.5">
                  {bookings.slice(0, 5).map((b) => (
                    <div
                      key={b.id}
                      className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[#0F172A] truncate">
                          {b.vehicle?.model || b.vehicleModel || b.vehicleId}
                        </p>
                        <p className="text-[#64748B] truncate">
                          {b.customerName} • #{b.id}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono font-bold text-[#0F172A]">{formatINR(b.total)}</p>
                        <p className="text-[10px] font-bold uppercase text-[#2563EB]">
                          {b.status.replace(/_/g, " ")}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-heading font-bold text-base text-[#0F172A]">
                  Quick Fleet Snapshot
                </h2>
                <button
                  type="button"
                  onClick={() => navigateTab("vehicles")}
                  className="text-xs font-bold text-[#2563EB] hover:underline cursor-pointer"
                >
                  Open Fleet Desk →
                </button>
              </div>
              <div className="space-y-2.5">
                {vehicles.slice(0, 5).map((v) => (
                  <div
                    key={v.id}
                    className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-[#0F172A] truncate">{v.model}</p>
                      <p className="text-[#64748B]">
                        {v.regNumber || v.id} • {formatINR(v.pricePerDay)}/day
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                        v.maintenanceMode
                          ? "bg-amber-100 text-amber-800"
                          : v.available
                            ? "bg-green-100 text-[#16A34A]"
                            : "bg-slate-200 text-[#64748B]"
                      }`}
                    >
                      {v.maintenanceMode ? "Maintenance" : v.available ? "Available" : "Unavailable"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: FLEET CRUD */}
      {activeTab === "vehicles" && (
        <div className="space-y-4">
          {vehicles.length === 0 ? (
            <EmptyState
              title="No vehicles registered in this hub"
              description="Add your first bike, scooty, or car to publish live availability on the RideHub marketplace."
              actionLabel="Add First Vehicle"
              onAction={openAddVehicle}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {vehicles.map((v) => (
                <div
                  key={v.id}
                  className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden shadow-xs flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-16/10 bg-slate-100 relative overflow-hidden">
                      <img
                        src={resolveVehicleImageSrc(v.images?.[0], v.model, v.type)}
                        alt={v.model}
                        onError={(e) => handleVehicleImgError(e, v.model, v.type)}
                        className="w-full h-full object-cover"
                      />
                      <span
                        className={`absolute top-3 right-3 text-[10px] font-bold px-2.5 py-1 rounded-full shadow-xs ${
                          v.maintenanceMode
                            ? "bg-amber-100 text-amber-800"
                            : v.available
                              ? "bg-green-100 text-[#16A34A]"
                              : "bg-red-100 text-[#DC2626]"
                        }`}
                      >
                        {v.maintenanceMode
                          ? "Maintenance Hold"
                          : v.available
                            ? "Active in Marketplace"
                            : "Paused"}
                      </span>
                    </div>

                    <div className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[11px] font-bold text-[#64748B] uppercase">
                            {v.brand} • {v.type} • {v.year}
                          </p>
                          <h3 className="font-heading font-bold text-base text-[#0F172A]">
                            {v.model}
                          </h3>
                        </div>
                        <span className="text-[11px] font-mono font-semibold text-[#64748B] bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-0.5 rounded">
                          {v.regNumber || v.id}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs pt-2 border-t border-[#E2E8F0]">
                        <span>
                          <strong className="font-mono text-[#0F172A]">
                            {formatINR(v.pricePerHour)}
                          </strong>
                          /hr •{" "}
                          <strong className="font-mono text-[#0F172A]">
                            {formatINR(v.pricePerDay)}
                          </strong>
                          /day
                        </span>
                        <span className="text-[#64748B]">Deposit {formatINR(v.deposit)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="px-4 py-3 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditVehicle(v)}
                      className="flex-1 py-1.5 px-2.5 bg-white hover:bg-slate-50 border border-[#E2E8F0] rounded-lg text-xs font-bold text-[#0F172A] flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Edit3 size={13} /> Edit
                    </button>
                    <button
                      type="button"
                      disabled={busyId === v.id}
                      onClick={() => void handleToggleMaintenance(v)}
                      className="flex-1 py-1.5 px-2.5 bg-white hover:bg-slate-50 border border-[#E2E8F0] rounded-lg text-xs font-bold text-[#0F172A] flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Wrench size={13} /> {v.maintenanceMode ? "Activate" : "Service"}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === v.id}
                      onClick={() => setDeleteTarget(v)}
                      aria-label={`Delete ${v.model}`}
                      className="p-1.5 bg-red-50 hover:bg-red-100 border border-red-200 text-[#DC2626] rounded-lg cursor-pointer"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: BOOKINGS LIFECYCLE */}
      {activeTab === "bookings" && (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
            <h2 className="font-heading font-bold text-lg text-[#0F172A]">
              Live Shop Bookings ({bookings.length})
            </h2>
          </div>

          {bookings.length === 0 ? (
            <EmptyState
              title="No bookings yet"
              description="Customer reservations for this garage will appear here in chronological order."
            />
          ) : (
            <div className="space-y-3">
              {bookings.map((b) => (
                <div
                  key={b.id}
                  className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-xs text-[#2563EB]">#{b.id}</span>
                      <span className="font-heading font-bold text-sm text-[#0F172A]">
                        {b.vehicle?.model || b.vehicleModel || b.vehicleId}
                      </span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white border border-[#E2E8F0] capitalize">
                        {b.status.replace(/_/g, " ")}
                      </span>
                    </div>
                    <p className="text-xs text-[#64748B]">
                      Renter: <strong className="text-[#0F172A]">{b.customerName}</strong> •{" "}
                      {formatDateTime(b.pickupAt)} → {formatDateTime(b.returnAt)}
                    </p>
                    <p className="text-xs text-[#64748B]">
                      Total Paid: <strong className="font-mono text-[#0F172A]">{formatINR(b.total)}</strong>{" "}
                      (incl. {formatINR(b.deposit)} escrow deposit)
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {b.status === "pending_partner_acceptance" && (
                      <>
                        <button
                          type="button"
                          disabled={busyId === b.id}
                          onClick={() => void handleBookingTransition(b.id, "accept")}
                          className="px-3.5 py-2 bg-[#16A34A] hover:bg-green-700 text-white text-xs font-bold rounded-lg flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 size={14} /> Accept
                        </button>
                        <button
                          type="button"
                          disabled={busyId === b.id}
                          onClick={() => setRejectTarget(b)}
                          className="px-3.5 py-2 bg-red-50 hover:bg-red-100 border border-red-200 text-[#DC2626] text-xs font-bold rounded-lg flex items-center gap-1 cursor-pointer"
                        >
                          <XCircle size={14} /> Reject
                        </button>
                      </>
                    )}

                    {b.status === "confirmed" && (
                      <button
                        type="button"
                        disabled={busyId === b.id}
                        onClick={() => void handleBookingTransition(b.id, "handover")}
                        className="px-3.5 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold rounded-lg flex items-center gap-1 cursor-pointer"
                      >
                        <KeyRound size={14} /> Start Handover
                      </button>
                    )}

                    {b.status === "active" && (
                      <button
                        type="button"
                        disabled={busyId === b.id}
                        onClick={() => void handleBookingTransition(b.id, "complete")}
                        className="px-3.5 py-2 bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-bold rounded-lg flex items-center gap-1 cursor-pointer"
                      >
                        <Flag size={14} /> Mark Returned & Complete
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => navigate(`/dashboard/inspections/${b.id}`)}
                      className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-[#E2E8F0] text-xs font-bold text-[#0F172A] rounded-lg flex items-center gap-1 cursor-pointer"
                    >
                      <FileSearch size={14} /> Inspection Audit
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: AI DYNAMIC PRICING */}
      {activeTab === "pricing" && (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
            <div>
              <h2 className="font-heading font-bold text-lg text-[#0F172A] flex items-center gap-2">
                <TrendingUp size={20} className="text-[#2563EB]" /> Gemini AI Dynamic Pricing Engine
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Generates demand-aware price recommendations strictly from your live fleet vehicles in <strong>{shop.name}</strong>.
              </p>
            </div>
            <button
              type="button"
              disabled={priceRecsLoading}
              onClick={() => void handleRunAiPricing()}
              className="px-4 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:bg-slate-300 text-white text-xs font-bold rounded-xl flex items-center gap-2 cursor-pointer"
            >
              {priceRecsLoading ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Sparkles size={14} />
              )}
              <span>Generate Live Price Recommendations</span>
            </button>
          </div>

          {priceRecsError && (
            <ErrorState
              title="AI Pricing Engine Unavailable (503)"
              message={priceRecsError}
              onRetry={() => void handleRunAiPricing()}
            />
          )}

          {priceRecs.length > 0 && (
            <div className="space-y-3">
              {priceRecsModel && (
                <p className="text-[11px] font-mono text-[#64748B]">
                  Generated live via server model: <strong>{priceRecsModel}</strong>
                </p>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {priceRecs.map((rec) => (
                  <div
                    key={rec.vehicleId}
                    className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <h3 className="font-heading font-bold text-sm text-[#0F172A]">
                          {rec.model}
                        </h3>
                        <span className="text-[11px] font-bold bg-blue-50 text-[#2563EB] px-2 py-0.5 rounded">
                          {rec.reasonTag}
                        </span>
                      </div>
                      <p className="text-xs text-[#64748B]">{rec.rationale}</p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-[#E2E8F0]">
                      <span className="text-xs font-mono font-bold text-[#0F172A]">
                        {formatINR(rec.suggestedHourlyRate)}/hr • {formatINR(rec.suggestedDailyRate)}
                        /day
                      </span>
                      <button
                        type="button"
                        disabled={busyId === rec.vehicleId}
                        onClick={() => void handleApplyRecommendedRate(rec)}
                        className="px-3 py-1.5 bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-bold rounded-lg cursor-pointer"
                      >
                        Apply Rate
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!priceRecsLoading && !priceRecsError && priceRecs.length === 0 && (
            <EmptyState
              icon={<Sparkles size={22} className="text-[#2563EB]" />}
              title="Ready to analyze your fleet pricing"
              description="Click 'Generate Live Price Recommendations' above to query Gemini using your real garage fleet models."
            />
          )}
        </div>
      )}

      {/* TAB: GEMINI AI LAB */}
      {activeTab === "insights" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
              <div>
                <h2 className="font-heading font-bold text-lg text-[#0F172A] flex items-center gap-2">
                  <Sparkles size={20} className="text-[#2563EB]" /> Gemini Fleet Operations Insights
                </h2>
                <p className="text-xs text-[#64748B]">
                  Live operational analysis scoped strictly to <strong>{shop.name}</strong> ({vehicles.length} vehicles).
                </p>
              </div>
              <button
                type="button"
                disabled={aiInsightsLoading}
                onClick={() => void handleRunInsights()}
                className="px-4 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold rounded-xl flex items-center gap-2 cursor-pointer"
              >
                {aiInsightsLoading ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Sparkles size={14} />
                )}
                <span>Run Live Shop Analysis</span>
              </button>
            </div>

            {aiInsightsError && (
              <ErrorState
                title="AI Insights Service Unavailable (503)"
                message={aiInsightsError}
                onRetry={() => void handleRunInsights()}
              />
            )}

            {aiInsights.length > 0 && (
              <div className="space-y-3">
                {aiInsightsModel && (
                  <p className="text-[11px] font-mono text-[#64748B]">
                    Model: <strong>{aiInsightsModel}</strong>
                  </p>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {aiInsights.map((ins, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-heading font-bold text-sm text-[#0F172A]">
                          {ins.title}
                        </h3>
                        <span className="text-[10px] font-bold bg-green-50 text-[#16A34A] px-2 py-0.5 rounded">
                          {ins.impact}
                        </span>
                      </div>
                      <p className="text-xs text-[#64748B] leading-relaxed">{ins.detail}</p>
                      <p className="text-xs font-semibold text-[#2563EB]">
                        Recommended action: {ins.action}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!aiInsightsLoading && !aiInsightsError && aiInsights.length === 0 && (
              <EmptyState
                icon={<Sparkles size={22} className="text-[#2563EB]" />}
                title="No cached AI hallucinations shown"
                description="Run a live Gemini analysis to inspect bookings, availability gaps, and fleet utilization."
              />
            )}
          </div>
        </div>
      )}

      {/* TAB: TRUST AUDIT */}
      {activeTab === "trust" && (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
            <div>
              <h2 className="font-heading font-bold text-lg text-[#0F172A]">
                Customer Trust Profile & Verified Reviews
              </h2>
              <p className="text-xs text-[#64748B]">
                Trust Score: <strong>{shop.trust.overall}/5</strong> across{" "}
                {shop.trust.reviewCount} verified rider review(s).
              </p>
            </div>
            <button
              type="button"
              disabled={reviewLoading}
              onClick={() => void handleRunReviewAnalysis()}
              className="px-4 py-2 bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-bold rounded-xl flex items-center gap-2 cursor-pointer"
            >
              {reviewLoading ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Sparkles size={14} />
              )}
              <span>Analyze Customer Reviews</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: "Honesty & Deposit", val: shop.trust.honesty },
              { label: "Mechanical Condition", val: shop.trust.condition },
              { label: "Pickup Punctuality", val: shop.trust.punctuality },
              { label: "Communication", val: shop.trust.communication },
            ].map((item) => (
              <div key={item.label} className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-[11px] font-bold text-[#64748B]">{item.label}</p>
                <p className="font-mono font-bold text-xl text-[#0F172A] mt-1 flex items-center gap-1">
                  <Star size={16} className="text-amber-500 fill-amber-500" />
                  {item.val}
                </p>
              </div>
            ))}
          </div>

          {reviewError && (
            <ErrorState
              title="AI Review Analysis Unavailable (503)"
              message={reviewError}
              onRetry={() => void handleRunReviewAnalysis()}
            />
          )}

          {reviewSummary && (
            <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 space-y-2 text-xs">
              <p className="font-bold text-[#0F172A]">
                Sentiment: {reviewSummary.sentiment || "Balanced"} ({reviewSummary.reviewCount}{" "}
                reviews • Model: {reviewSummary.model || "server"})
              </p>
              <p className="text-[#0F172A]">{reviewSummary.summary}</p>
            </div>
          )}

          <div className="space-y-3">
            {shop.reviews.map((r, i) => (
              <div key={r.id || i} className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <div className="flex items-center justify-between text-xs">
                  <strong className="text-[#0F172A]">{r.author}</strong>
                  <span className="text-[#64748B]">
                    {r.rating}/5 • {r.date}
                  </span>
                </div>
                <p className="text-xs text-[#64748B] mt-1">{r.comment}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: LIVE TELEMETRY MAP */}
      {activeTab === "fleet" && (
        <div className="space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-amber-900">
            <AlertTriangle size={16} className="shrink-0 mt-0.5 text-amber-700" />
            <span>
              <strong>Partner-Restricted Hardware Preview:</strong> Real-time GPS pins and ignition cut-off commands below require active cellular OBD/GPS trackers installed on fleet units and are isolated exclusively to verified partner accounts.
            </span>
          </div>
          <ShopkeeperFleetMap />
        </div>
      )}

      {/* MODAL: ADD / EDIT VEHICLE */}
      <Modal
        isOpen={vehicleModalOpen}
        onClose={() => setVehicleModalOpen(false)}
        title={editingVehicle ? `Edit ${editingVehicle.model}` : "Add New Fleet Vehicle"}
        subtitle="Changes update live marketplace inventory and pricing immediately."
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSaveVehicle} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1">Type *</label>
              <select
                value={vehicleForm.type}
                onChange={(e) =>
                  setVehicleForm((f) => ({ ...f, type: e.target.value as VehicleType }))
                }
                className="w-full px-3 py-2 border border-[#E2E8F0] rounded-lg text-sm bg-white"
              >
                <option value="scooty">Scooty</option>
                <option value="bike">Bike</option>
                <option value="car">Car</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1">Brand *</label>
              <input
                type="text"
                required
                value={vehicleForm.brand}
                onChange={(e) => setVehicleForm((f) => ({ ...f, brand: e.target.value }))}
                placeholder="Honda / Royal Enfield"
                className="w-full px-3 py-2 border border-[#E2E8F0] rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1">Model Name *</label>
              <input
                type="text"
                required
                value={vehicleForm.model}
                onChange={(e) => setVehicleForm((f) => ({ ...f, model: e.target.value }))}
                placeholder="Activa 6G / Hunter 350"
                className="w-full px-3 py-2 border border-[#E2E8F0] rounded-lg text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1">Reg Number</label>
              <input
                type="text"
                value={vehicleForm.regNumber}
                onChange={(e) => setVehicleForm((f) => ({ ...f, regNumber: e.target.value }))}
                placeholder="GA-03-RH-4821"
                className="w-full px-3 py-2 border border-[#E2E8F0] rounded-lg text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1">Year *</label>
              <input
                type="number"
                min={2015}
                max={2027}
                required
                value={vehicleForm.year}
                onChange={(e) => setVehicleForm((f) => ({ ...f, year: e.target.value }))}
                className="w-full px-3 py-2 border border-[#E2E8F0] rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1">Condition</label>
              <select
                value={vehicleForm.condition}
                onChange={(e) =>
                  setVehicleForm((f) => ({
                    ...f,
                    condition: e.target.value as "Mint" | "Good" | "Fair",
                  }))
                }
                className="w-full px-3 py-2 border border-[#E2E8F0] rounded-lg text-sm bg-white"
              >
                <option value="Mint">Mint</option>
                <option value="Good">Good</option>
                <option value="Fair">Fair</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1">Fuel *</label>
              <input
                type="text"
                required
                value={vehicleForm.fuel}
                onChange={(e) => setVehicleForm((f) => ({ ...f, fuel: e.target.value }))}
                className="w-full px-3 py-2 border border-[#E2E8F0] rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1">Mileage *</label>
              <input
                type="text"
                required
                value={vehicleForm.mileage}
                onChange={(e) => setVehicleForm((f) => ({ ...f, mileage: e.target.value }))}
                className="w-full px-3 py-2 border border-[#E2E8F0] rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1">Transmission *</label>
              <input
                type="text"
                required
                value={vehicleForm.transmission}
                onChange={(e) => setVehicleForm((f) => ({ ...f, transmission: e.target.value }))}
                className="w-full px-3 py-2 border border-[#E2E8F0] rounded-lg text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1">Hourly Rate (₹) *</label>
              <input
                type="number"
                min={1}
                required
                value={vehicleForm.pricePerHour}
                onChange={(e) => setVehicleForm((f) => ({ ...f, pricePerHour: e.target.value }))}
                className="w-full px-3 py-2 border border-[#E2E8F0] rounded-lg text-sm font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1">
                Daily Rate Cap (₹) *
              </label>
              <input
                type="number"
                min={1}
                required
                value={vehicleForm.pricePerDay}
                onChange={(e) => setVehicleForm((f) => ({ ...f, pricePerDay: e.target.value }))}
                className="w-full px-3 py-2 border border-[#E2E8F0] rounded-lg text-sm font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1">
                Security Deposit (₹) *
              </label>
              <input
                type="number"
                min={0}
                required
                value={vehicleForm.deposit}
                onChange={(e) => setVehicleForm((f) => ({ ...f, deposit: e.target.value }))}
                className="w-full px-3 py-2 border border-[#E2E8F0] rounded-lg text-sm font-mono font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1">Image URL</label>
              <input
                type="text"
                value={vehicleForm.imageUrl}
                onChange={(e) => setVehicleForm((f) => ({ ...f, imageUrl: e.target.value }))}
                placeholder="/vehicles/activa-6g.jpg"
                className="w-full px-3 py-2 border border-[#E2E8F0] rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1">
                Included Accessories (comma-separated)
              </label>
              <input
                type="text"
                value={vehicleForm.accessories}
                onChange={(e) => setVehicleForm((f) => ({ ...f, accessories: e.target.value }))}
                className="w-full px-3 py-2 border border-[#E2E8F0] rounded-lg text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0F172A] mb-1">
              Pre-Rental Inspection Notes
            </label>
            <input
              type="text"
              value={vehicleForm.damageNotes}
              onChange={(e) => setVehicleForm((f) => ({ ...f, damageNotes: e.target.value }))}
              className="w-full px-3 py-2 border border-[#E2E8F0] rounded-lg text-sm"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setVehicleModalOpen(false)}
              className="px-4 py-2 border border-[#E2E8F0] rounded-lg text-xs font-bold text-[#64748B] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingVehicle}
              className="px-5 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:bg-slate-300 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              {savingVehicle && <Loader2 size={14} className="animate-spin" />}
              <span>{editingVehicle ? "Save Changes" : "Publish Vehicle"}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* CONFIRM DELETE */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Remove Vehicle from Fleet"
        description={`Are you sure you want to remove "${deleteTarget?.model}" (${deleteTarget?.regNumber || deleteTarget?.id})? Vehicles with active, confirmed, or pending bookings cannot be deleted.`}
        confirmLabel="Remove Vehicle"
        danger
        loading={Boolean(deleteTarget && busyId === deleteTarget.id)}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* MODAL: REJECT BOOKING REASON */}
      <Modal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={`Reject Booking #${rejectTarget?.id || ""}`}
        subtitle="Provide a clear reason to refund the customer cleanly."
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <textarea
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            className="w-full p-3 border border-[#E2E8F0] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRejectTarget(null)}
              className="px-4 py-2 border border-[#E2E8F0] rounded-lg text-xs font-bold text-[#64748B] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!rejectTarget || busyId === rejectTarget.id}
              onClick={() =>
                rejectTarget &&
                void handleBookingTransition(rejectTarget.id, "reject", rejectReason.trim())
              }
              className="px-4 py-2 bg-[#DC2626] hover:bg-red-700 text-white rounded-lg text-xs font-bold cursor-pointer"
            >
              Confirm Rejection
            </button>
          </div>
        </div>
      </Modal>
      </div>
    </div>
  );
};
