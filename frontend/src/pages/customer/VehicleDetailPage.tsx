import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { apiRequest, ApiError } from "../../api/client";
import { getPreviewVehicleById } from "../../data/previewCatalog";
import { handleVehicleImgError, resolveVehicleImageSrc } from "../../utils/vehicleMedia";
import { formatINR } from "../../utils/formatters";
import {
  calculateClientPricing,
  formatDisplayDateTime,
  formatDurationLabel,
} from "../../utils/dateUtils";
import { PageBanner } from "../../components/common/PageBanner";
import { TrustScoreCard } from "../../components/common/TrustScoreCard";
import { Modal } from "../../components/ui/Modal";
import { ErrorState, LoadingSkeletonGrid } from "../../components/ui/StateBlocks";
import { Shop, Vehicle } from "../../types";
import {
  Fuel,
  Gauge,
  Calendar,
  CheckCircle2,
  Package,
  Camera,
  Truck,
  Eye,
  ShieldCheck,
  Star,
  MapPin,
  ArrowRight,
  Clock,
  FileCheck2,
  Settings2,
  Check,
  Heart,
} from "lucide-react";

export const VehicleDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { searchState } = useApp();

  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [shop, setShop] = useState<Shop | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [isFavorited, setIsFavorited] = useState(false);

  const [isWalkaroundOpen, setIsWalkaroundOpen] = useState(false);
  const [activeWalkaroundTab, setActiveWalkaroundTab] = useState<
    "exterior" | "odometer" | "tyres" | "engine"
  >("exterior");

  useEffect(() => {
    let active = true;
    async function load() {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const res = await apiRequest<{ vehicle: Vehicle; shop: Shop | null }>(
          `/api/vehicles/${encodeURIComponent(id)}`
        );
        if (!active) return;
        setVehicle(res.vehicle);
        setShop(res.shop);
      } catch (err: unknown) {
        if (!active) return;
        const preview =
          err instanceof ApiError && (err.status === 0 || err.status >= 500 || err.code === "NETWORK_ERROR")
            ? getPreviewVehicleById(id)
            : null;
        if (preview) {
          setVehicle(preview.vehicle);
          setShop(preview.shop);
          setError(null);
        } else {
          setError(err instanceof Error ? err.message : "Failed to load vehicle details.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <LoadingSkeletonGrid count={2} />
      </div>
    );
  }

  if (error || !vehicle) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <ErrorState
          title="Vehicle Not Found"
          message={error || "This vehicle could not be found."}
          onRetry={() => navigate("/explore")}
        />
      </div>
    );
  }

  const sections =
    vehicle.walkaroundSections && vehicle.walkaroundSections.length > 0
      ? vehicle.walkaroundSections
      : [
          {
            key: "exterior" as const,
            label: "Exterior & Panels",
            imageUrl: vehicle.images[0] || "/vehicles/activa-6g.jpg",
            notes: vehicle.damageNotes || "Bodywork verified prior to handover.",
            status: vehicle.condition,
          },
          {
            key: "odometer" as const,
            label: "Odometer & Fuel Level",
            imageUrl: vehicle.images[0] || "/vehicles/activa-6g.jpg",
            notes: `Fuel: ${vehicle.fuel} · Mileage: ${vehicle.mileage}`,
            status: "Fuel Verified",
          },
          {
            key: "tyres" as const,
            label: "Tyre Tread & Brakes",
            imageUrl: vehicle.images[0] || "/vehicles/activa-6g.jpg",
            notes: "Tyre pressure & brake pads checked before dispatch.",
            status: "Brakes Checked",
          },
          {
            key: "engine" as const,
            label: "Engine & Exhaust Health",
            imageUrl: vehicle.images[0] || "/vehicles/activa-6g.jpg",
            notes: `${vehicle.transmission} transmission & engine inspected clean.`,
            status: "Serviced",
          },
        ];

  const activeSection = sections.find((s) => s.key === activeWalkaroundTab) || sections[0];

  const quote = calculateClientPricing({
    durationHours: searchState.durationHours || 24,
    pricePerHour: vehicle.pricePerHour,
    pricePerDay: vehicle.pricePerDay,
    deposit: vehicle.deposit,
    delivery: false,
  });

  const isUnavailable = !vehicle.available || Boolean(vehicle.maintenanceMode);

  return (
    <div className="pb-16 space-y-6">
      {/* Screen 13 Scenic Header Banner */}
      <PageBanner
        eyebrow="Verified Rental Specification"
        title="Vehicle Details"
        accentWord="Details"
        subtitle="Complete inspection logs, specifications, rental inclusions and verified reviews before you reserve."
        backTo="/explore"
        backLabel="Back to Results"
        breadcrumbs={[
          { label: "Rentals", to: "/rentals" },
          { label: "Results", to: "/explore" },
          { label: vehicle.model },
        ]}
      >
        {/* Top White Showcase Card */}
        <div className="bg-white text-[#172B45] rounded-3xl border border-[#D4E1F0] p-5 sm:p-7 shadow-[0_18px_46px_rgba(15,23,42,0.08)] grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Gallery + 360 Walkaround Trigger */}
          <div className="lg:col-span-5 space-y-3">
            <div className="relative aspect-[16/10] rounded-xl overflow-hidden bg-slate-100 border border-[#E2E8F0]">
              <img
                src={resolveVehicleImageSrc(
                  vehicle.images[selectedImageIdx] || vehicle.images[0],
                  vehicle.model,
                  vehicle.type
                )}
                alt={vehicle.model}
                onError={(e) => handleVehicleImgError(e, vehicle.model, vehicle.type)}
                className="w-full h-full object-cover"
              />
              {vehicle.dynamicPriceTag && (
                <span className="absolute top-3 left-3 bg-[#172B45] text-white text-[11px] font-bold px-2.5 py-1 rounded-lg">
                  {vehicle.dynamicPriceTag}
                </span>
              )}
              <button
                type="button"
                onClick={() => setIsFavorited((f) => !f)}
                aria-label="Toggle wishlist"
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/95 text-[#172B45] flex items-center justify-center shadow-sm cursor-pointer"
              >
                <Heart
                  size={15}
                  className={isFavorited ? "fill-[#DC2626] text-[#DC2626]" : "text-[#64748B]"}
                />
              </button>
              <button
                type="button"
                onClick={() => setIsWalkaroundOpen(true)}
                className="absolute bottom-3 right-3 bg-white/95 hover:bg-white text-[#172B45] border border-[#E2E8F0] px-3 py-1.5 rounded-xl text-[11px] font-bold shadow-md flex items-center gap-1.5 cursor-pointer"
              >
                <Eye size={13} className="text-[#2563EB]" />
                <span>360° Walkaround</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 overflow-x-auto">
                {vehicle.images.map((img, idx) => (
                  <button
                    type="button"
                    key={`${img}-${idx}`}
                    onClick={() => setSelectedImageIdx(idx)}
                    aria-label={`View photo ${idx + 1}`}
                    className={`w-16 h-11 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                      selectedImageIdx === idx
                        ? "border-[#2563EB]"
                        : "border-[#E2E8F0] opacity-75 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={resolveVehicleImageSrc(img, vehicle.model, vehicle.type)}
                      alt=""
                      onError={(e) => handleVehicleImgError(e, vehicle.model, vehicle.type)}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
              <span className="text-[11px] text-[#64748B] flex items-center gap-1 font-medium shrink-0">
                <Camera size={12} /> {vehicle.images.length} photos
              </span>
            </div>
          </div>

          {/* Center Specs & Key Features Grid */}
          <div className="lg:col-span-4 space-y-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-heading font-bold text-xl sm:text-2xl text-[#172B45]">
                  {vehicle.model}
                </h2>
                <span className="verified-seal">
                  <CheckCircle2 size={12} /> Verified Vehicle
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                <span className="inline-flex items-center gap-1 font-bold text-[#172B45] bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                  <Star size={12} className="text-amber-500 fill-amber-500" />
                  {vehicle.rating.toFixed(1)} ({vehicle.totalTrips} trips)
                </span>
                <span className="capitalize">
                  {vehicle.type} · {vehicle.brand} · {vehicle.year}
                </span>
              </div>

              <p className="text-xs text-[#475569] leading-relaxed pt-1">{vehicle.damageNotes}</p>
            </div>

            <div className="flex flex-wrap items-center gap-4 py-2 border-y border-[#E2E8F0] text-xs font-semibold text-[#172B45]">
              <span className="flex items-center gap-1.5">
                <Fuel size={14} className="text-[#2563EB]" /> {vehicle.fuel}
              </span>
              <span className="flex items-center gap-1.5">
                <Settings2 size={14} className="text-[#2563EB]" /> {vehicle.transmission}
              </span>
              <span className="flex items-center gap-1.5">
                <Gauge size={14} className="text-[#2563EB]" /> {vehicle.mileage}
              </span>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                Key Features & Gear
              </p>
              <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                {[
                  { icon: ShieldCheck, label: `${vehicle.condition} Audit` },
                  { icon: Package, label: vehicle.accessories[0] || "Helmets" },
                  { icon: Truck, label: "Doorstep Ready" },
                ].map((feat) => {
                  const Icon = feat.icon;
                  return (
                    <div
                      key={feat.label}
                      className="p-2.5 rounded-xl bg-[#F0F6FF] border border-[#DCE6F5] flex flex-col items-center gap-1"
                    >
                      <Icon size={15} className="text-[#2563EB]" />
                      <span className="font-semibold text-[#172B45] truncate w-full">
                        {feat.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Embedded Booking & Rate Summary Box */}
          <div className="lg:col-span-3 bg-[#F8FBFF] rounded-2xl p-4 sm:p-5 border border-[#D4E1F0] space-y-4">
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-heading font-extrabold text-2xl text-[#172B45] tabular-nums">
                  {formatINR(vehicle.pricePerDay)}
                </span>
                <span className="text-xs text-[#64748B]">/ day</span>
              </div>
              <p className="text-xs text-[#64748B] tabular-nums">
                {formatINR(vehicle.pricePerHour)}/hr · Est.{" "}
                <strong className="text-[#172B45]">{formatINR(quote.baseAmount)}</strong> (
                {formatDurationLabel(quote.durationHours)})
              </p>
            </div>

            <div className="space-y-2.5 pt-3 border-t border-[#E2E8F0] text-xs">
              <div className="flex items-start gap-2">
                <MapPin size={14} className="text-[#2563EB] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <span className="block text-[10px] font-bold text-[#64748B] uppercase">
                    Pickup Hub
                  </span>
                  <span className="font-bold text-[#172B45] truncate block">
                    {shop ? `${shop.area}, ${shop.city}` : vehicle.shopArea || "Verified Hub"}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <Calendar size={14} className="text-[#2563EB] shrink-0 mt-0.5" />
                <div>
                  <span className="block text-[10px] font-bold text-[#64748B] uppercase">
                    Pickup Time
                  </span>
                  <span className="font-semibold text-[#172B45] tabular-nums">
                    {formatDisplayDateTime(searchState.pickupAt)}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <Clock size={14} className="text-[#2563EB] shrink-0 mt-0.5" />
                <div>
                  <span className="block text-[10px] font-bold text-[#64748B] uppercase">
                    Return Time
                  </span>
                  <span className="font-semibold text-[#172B45] tabular-nums">
                    {formatDisplayDateTime(searchState.returnAt)}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-[#E2E8F0] text-[11px] text-[#64748B] space-y-1">
              <div className="flex justify-between">
                <span>Platform Operational Fee</span>
                <span className="font-semibold text-[#172B45] tabular-nums">
                  {formatINR(quote.platformFee)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Refundable Deposit</span>
                <span className="font-semibold text-[#16A34A] tabular-nums">
                  {formatINR(quote.deposit)}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={isUnavailable}
              onClick={() => navigate(`/book/${vehicle.id}`)}
              className="w-full py-3 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-heading font-bold text-sm rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-[0_8px_20px_rgba(37,99,235,0.22)]"
            >
              <span>{isUnavailable ? "Currently Unavailable" : "Book This Vehicle"}</span>
              {!isUnavailable && <ArrowRight size={15} />}
            </button>
          </div>
        </div>
      </PageBanner>

      {/* Bottom 3-Column Bento Grid: Information, Inclusions, Policy */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1: Vehicle Information */}
          <div className="bg-white rounded-2xl border border-[#D4E1F0] p-6 shadow-[0_6px_22px_rgba(15,23,42,0.04)] space-y-4">
            <h3 className="font-heading font-bold text-base text-[#172B45]">
              Vehicle Information
            </h3>
            <dl className="divide-y divide-[#E2E8F0] text-xs">
              {[
                { k: "Brand", v: vehicle.brand },
                { k: "Model", v: vehicle.model },
                { k: "Type", v: vehicle.type },
                { k: "Reg Number", v: vehicle.regNumber || "Verified RC" },
                { k: "Fuel Type", v: vehicle.fuel },
                { k: "Transmission", v: vehicle.transmission },
                { k: "Mileage", v: vehicle.mileage },
                { k: "Model Year", v: String(vehicle.year) },
              ].map((row) => (
                <div key={row.k} className="py-2 flex items-center justify-between gap-2">
                  <dt className="text-[#64748B] font-medium">{row.k}</dt>
                  <dd className="font-bold text-[#172B45] capitalize text-right">{row.v}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Card 2: Rental Inclusions */}
          <div className="bg-white rounded-2xl border border-[#D4E1F0] p-6 shadow-[0_6px_22px_rgba(15,23,42,0.04)] space-y-4">
            <h3 className="font-heading font-bold text-base text-[#172B45]">Rental Inclusions</h3>
            <ul className="space-y-3 text-xs text-[#172B45]">
              {[
                "Capped daily rental billing protection",
                "Timestamped pickup & return digital inspection",
                "24×7 roadside support during trip",
                ...vehicle.accessories.map((a) => `Included: ${a}`),
              ].map((inc) => (
                <li key={inc} className="flex items-start gap-2.5">
                  <Check size={15} className="text-[#2563EB] shrink-0 mt-0.5" />
                  <span className="font-medium leading-relaxed">{inc}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Card 3: Rental Policy */}
          <div className="bg-white rounded-2xl border border-[#D4E1F0] p-6 shadow-[0_6px_22px_rgba(15,23,42,0.04)] space-y-4">
            <h3 className="font-heading font-bold text-base text-[#172B45]">Rental Policy</h3>
            <ul className="space-y-3 text-xs text-[#172B45]">
              <li className="flex items-start gap-2.5">
                <FileCheck2 size={15} className="text-[#2563EB] shrink-0 mt-0.5" />
                <span>Valid Driving Licence & Government ID verification required</span>
              </li>
              <li className="flex items-start gap-2.5">
                <ShieldCheck size={15} className="text-[#16A34A] shrink-0 mt-0.5" />
                <span>
                  Refundable Security Deposit: <strong className="tabular-nums">{formatINR(vehicle.deposit)}</strong>
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock size={15} className="text-[#2563EB] shrink-0 mt-0.5" />
                <span>100% / 50% / 0% transparent lead-time cancellation refund tiers</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Truck size={15} className="text-[#2563EB] shrink-0 mt-0.5" />
                <span>Doorstep delivery optional (+₹99 to +₹449 by distance zone)</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Ratings, Reviews & Partner Garage Trust Audit */}
        {shop && (
          <div className="bg-white rounded-2xl border border-[#D4E1F0] p-6 shadow-[0_6px_22px_rgba(15,23,42,0.04)] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D4E1F0] pb-4">
              <div>
                <h3 className="font-heading font-bold text-lg text-[#172B45]">
                  Partner Garage & Verified Reviews
                </h3>
                <p className="text-xs text-[#64748B]">
                  {shop.name} · {shop.address}
                </p>
              </div>
              <Link
                to={`/shop/${shop.id}`}
                className="text-xs font-bold text-[#2563EB] hover:underline flex items-center gap-1"
              >
                <span>Inspect Garage ({shop.trust.reviewCount} reviews)</span>
                <ArrowRight size={13} />
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5">
                <TrustScoreCard trust={shop.trust} isHubX={shop.isHubX} />
              </div>
              <div className="lg:col-span-7 space-y-3">
                {shop.reviews.slice(0, 2).map((rev, i) => (
                  <div
                    key={rev.id || i}
                    className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#172B45]">{rev.author}</span>
                      <span className="flex items-center gap-1 text-amber-500 font-bold">
                        <Star size={12} className="fill-amber-500" /> {rev.rating}.0 ·{" "}
                        <span className="text-[#64748B] font-normal">{rev.date}</span>
                      </span>
                    </div>
                    <p className="text-[#475569] leading-relaxed">{rev.comment}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 360° Walkaround Modal */}
      <Modal
        isOpen={isWalkaroundOpen}
        onClose={() => setIsWalkaroundOpen(false)}
        title={`360° Digital Inspection — ${vehicle.model}`}
        subtitle="Inspect each verified checkpoint before reserving"
        maxWidthClass="max-w-3xl"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {sections.map((sec) => (
              <button
                type="button"
                key={sec.key}
                onClick={() => setActiveWalkaroundTab(sec.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  activeWalkaroundTab === sec.key
                    ? "bg-[#2563EB] text-white"
                    : "bg-[#F8FAFC] text-[#172B45] border border-[#E2E8F0] hover:bg-slate-100"
                }`}
              >
                {sec.label}
              </button>
            ))}
          </div>

          <div className="rounded-xl overflow-hidden border border-[#E2E8F0] bg-slate-900 relative aspect-16/9">
            <img
              src={activeSection.imageUrl}
              alt={`${vehicle.model} - ${activeSection.label}`}
              className="w-full h-full object-cover"
            />
            <div className="absolute top-3 left-3 bg-[#172B45]/90 text-white text-xs font-bold px-3 py-1 rounded-lg">
              {activeSection.label}
            </div>
            <div className="absolute top-3 right-3 bg-[#16A34A] text-white text-xs font-bold px-3 py-1 rounded-lg">
              {activeSection.status}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs space-y-1">
            <span className="font-bold text-[#172B45] block">Inspector Notes:</span>
            <p className="text-[#64748B] leading-relaxed">{activeSection.notes}</p>
          </div>
        </div>
      </Modal>
    </div>
  );
};
