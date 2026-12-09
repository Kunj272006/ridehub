import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { apiRequest, ApiError } from "../../api/client";
import { filterPreviewVehicles } from "../../data/previewCatalog";
import { handleVehicleImgError, resolveVehicleImageSrc } from "../../utils/vehicleMedia";
import { Vehicle, Shop } from "../../types";
import { formatINR } from "../../utils/formatters";
import { calculateClientPricing, formatDisplayDateTime, formatDurationLabel } from "../../utils/dateUtils";
import { PageBanner } from "../../components/common/PageBanner";
import { LocationMapPickerModal, POPULAR_HOTSPOTS } from "../../components/common/LocationMapPickerModal";
import { LiveMap } from "../../components/gps/LiveMap";
import { EmptyState, ErrorState, LoadingSkeletonGrid } from "../../components/ui/StateBlocks";
import {
  MapPin,
  Search,
  Layers,
  Crosshair,
  Sparkles,
  RotateCcw,
  SlidersHorizontal,
  Fuel,
  Gauge,
  Settings2,
  ShieldCheck,
  Heart,
  Star,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Car,
} from "lucide-react";

export const ExplorePage: React.FC = () => {
  const { currentUser, searchState, setSearchState } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [selectedType, setSelectedType] = useState<string>(
    searchParams.get("type") || searchState.vehicleType || "all"
  );
  const [selectedLocation, setSelectedLocation] = useState<string>(
    searchParams.get("location") || searchState.location || "Panaji, Goa"
  );
  const [searchQuery, setSearchQuery] = useState<string>(
    searchParams.get("q") || searchState.searchQuery || ""
  );
  const [hubXOnly, setHubXOnly] = useState<boolean>(searchParams.get("hubx") === "true");
  const [availableOnly, setAvailableOnly] = useState<boolean>(searchParams.get("available") === "true");
  const [fuelFilter, setFuelFilter] = useState<string>(searchParams.get("fuel") || "all");
  const [transmissionFilter, setTransmissionFilter] = useState<string>(
    searchParams.get("transmission") || "all"
  );
  const [minTrustScore, setMinTrustScore] = useState<number>(
    parseFloat(searchParams.get("minTrust") || "0") || 0
  );
  const [maxPrice, setMaxPrice] = useState<number>(
    parseFloat(searchParams.get("maxPrice") || "3000") || 3000
  );
  const [sortBy, setSortBy] = useState<string>(searchParams.get("sort") || "recommended");
  const [viewMode, setViewMode] = useState<"list" | "split">("list");

  const [coords, setCoords] = useState<{ lat?: number; lng?: number }>(() => {
    const pLat = parseFloat(searchParams.get("lat") || "");
    const pLng = parseFloat(searchParams.get("lng") || "");
    if (!Number.isNaN(pLat) && !Number.isNaN(pLng)) return { lat: pLat, lng: pLng };
    if (searchState.lat && searchState.lng) return { lat: searchState.lat, lng: searchState.lng };
    return { lat: 15.4989, lng: 73.8278 };
  });

  const pickupAt = searchParams.get("pickupAt") || searchState.pickupAt;
  const returnAt = searchParams.get("returnAt") || searchState.returnAt;

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [activeShopPin, setActiveShopPin] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isPreviewFallback, setIsPreviewFallback] = useState<boolean>(false);
  const [isMapModalOpen, setIsMapModalOpen] = useState(false);
  const [isDetectingGps, setIsDetectingGps] = useState(false);
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Scope favorites visually per active account (cleared when user changes)
  useEffect(() => {
    setFavorites({});
  }, [currentUser?.id]);

  const loadFilteredMarketplace = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (selectedType !== "all") qs.set("type", selectedType);
      if (searchQuery.trim()) qs.set("q", searchQuery.trim());
      if (selectedLocation.trim()) qs.set("location", selectedLocation.trim());
      if (hubXOnly) qs.set("hubxOnly", "true");
      if (availableOnly) qs.set("availableOnly", "true");
      if (fuelFilter !== "all") qs.set("fuel", fuelFilter);
      if (transmissionFilter !== "all") qs.set("transmission", transmissionFilter);
      if (minTrustScore > 0) qs.set("minTrust", String(minTrustScore));
      if (maxPrice < 3000) qs.set("maxPrice", String(maxPrice));
      if (sortBy) qs.set("sort", sortBy);
      if (pickupAt) qs.set("pickupAt", pickupAt);
      if (returnAt) qs.set("returnAt", returnAt);
      if (coords.lat !== undefined && coords.lng !== undefined) {
        qs.set("lat", String(coords.lat));
        qs.set("lng", String(coords.lng));
      }

      const shopQs = new URLSearchParams();
      if (selectedLocation.trim()) shopQs.set("location", selectedLocation.trim());
      if (coords.lat !== undefined && coords.lng !== undefined) {
        shopQs.set("lat", String(coords.lat));
        shopQs.set("lng", String(coords.lng));
      }

      const [vehRes, shopRes] = await Promise.all([
        apiRequest<{ vehicles: Vehicle[] }>(`/api/vehicles?${qs.toString()}`),
        apiRequest<{ shops: Shop[] }>(`/api/shops?${shopQs.toString()}`),
      ]);

      setVehicles(vehRes.vehicles || []);
      setShops(shopRes.shops || []);
      setIsPreviewFallback(false);
      setActiveShopPin((prev) =>
        shopRes.shops?.some((s) => s.id === prev) ? prev : shopRes.shops?.[0]?.id || null
      );
    } catch (err: unknown) {
      if (
        err instanceof ApiError &&
        (err.status === 0 || err.status >= 500 || err.code === "NETWORK_ERROR")
      ) {
        const preview = filterPreviewVehicles({
          type: selectedType,
          q: searchQuery,
          location: selectedLocation,
          hubxOnly: hubXOnly,
          availableOnly,
          fuel: fuelFilter,
          transmission: transmissionFilter,
          minTrust: minTrustScore,
          maxPrice,
          sort: sortBy,
        });
        setVehicles(preview.vehicles);
        setShops(preview.shops);
        setIsPreviewFallback(true);
        setError(null);
        setActiveShopPin((prev) =>
          preview.shops.some((s) => s.id === prev) ? prev : preview.shops[0]?.id || null
        );
      } else {
        setError(err instanceof Error ? err.message : "Failed to load marketplace listings.");
        setVehicles([]);
        setShops([]);
        setIsPreviewFallback(false);
      }
    } finally {
      setLoading(false);
    }
  }, [
    selectedType,
    searchQuery,
    selectedLocation,
    hubXOnly,
    availableOnly,
    fuelFilter,
    transmissionFilter,
    minTrustScore,
    maxPrice,
    sortBy,
    pickupAt,
    returnAt,
    coords.lat,
    coords.lng,
  ]);

  useEffect(() => {
    void loadFilteredMarketplace();
  }, [loadFilteredMarketplace]);

  useEffect(() => {
    const nextParams = new URLSearchParams();
    if (selectedType !== "all") nextParams.set("type", selectedType);
    if (selectedLocation) nextParams.set("location", selectedLocation);
    if (searchQuery) nextParams.set("q", searchQuery);
    if (hubXOnly) nextParams.set("hubx", "true");
    if (availableOnly) nextParams.set("available", "true");
    if (fuelFilter !== "all") nextParams.set("fuel", fuelFilter);
    if (transmissionFilter !== "all") nextParams.set("transmission", transmissionFilter);
    if (minTrustScore > 0) nextParams.set("minTrust", String(minTrustScore));
    if (maxPrice < 3000) nextParams.set("maxPrice", String(maxPrice));
    if (sortBy !== "recommended") nextParams.set("sort", sortBy);
    if (pickupAt) nextParams.set("pickupAt", pickupAt);
    if (returnAt) nextParams.set("returnAt", returnAt);
    setSearchParams(nextParams, { replace: true });

    setSearchState((prev) => ({
      ...prev,
      vehicleType: selectedType,
      location: selectedLocation,
      searchQuery,
      lat: coords.lat,
      lng: coords.lng,
    }));
  }, [
    selectedType,
    selectedLocation,
    searchQuery,
    hubXOnly,
    availableOnly,
    fuelFilter,
    transmissionFilter,
    minTrustScore,
    maxPrice,
    sortBy,
    pickupAt,
    returnAt,
    coords.lat,
    coords.lng,
    setSearchParams,
    setSearchState,
  ]);

  const handleResetFilters = () => {
    setSelectedType("all");
    setSelectedLocation("Panaji, Goa");
    setSearchQuery("");
    setHubXOnly(false);
    setAvailableOnly(false);
    setFuelFilter("all");
    setTransmissionFilter("all");
    setMinTrustScore(0);
    setMaxPrice(3000);
    setSortBy("recommended");
    setCoords({ lat: 15.4989, lng: 73.8278 });
  };

  const handleDetectGps = () => {
    setIsDetectingGps(true);
    if (!("geolocation" in navigator)) {
      setIsDetectingGps(false);
      setSelectedLocation("Panaji, Goa");
      setCoords({ lat: 15.4989, lng: 73.8278 });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsDetectingGps(false);
        let nearest = POPULAR_HOTSPOTS[0];
        let minDist = Number.MAX_VALUE;
        for (const spot of POPULAR_HOTSPOTS) {
          const dist = Math.hypot(spot.lat - pos.coords.latitude, spot.lng - pos.coords.longitude);
          if (dist < minDist) {
            minDist = dist;
            nearest = spot;
          }
        }
        setSelectedLocation(nearest.name);
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {
        setIsDetectingGps(false);
        setSelectedLocation("Panaji, Goa");
        setCoords({ lat: 15.4989, lng: 73.8278 });
      },
      { timeout: 4000 }
    );
  };

  const selectedShopObj = shops.find((s) => s.id === activeShopPin) || shops[0] || null;
  const mapCenter = selectedShopObj
    ? { lat: selectedShopObj.lat, lng: selectedShopObj.lng }
    : coords.lat && coords.lng
      ? { lat: coords.lat, lng: coords.lng }
      : { lat: 15.4989, lng: 73.8278 };

  const durationHours = Math.max(
    1,
    Math.ceil((new Date(returnAt).getTime() - new Date(pickupAt).getTime()) / (60 * 60 * 1000)) || 24
  );

  return (
    <div className="pb-16">
      {/* Mountain Breeze Header + Compact Search Summary Bar */}
      <PageBanner
        eyebrow="Verified Self-Drive Marketplace"
        title="Rental Vehicles"
        accentWord="Vehicles"
        subtitle="Choose from verified cars, SUVs, motorcycles and scooters from trusted regional garages."
      >
        <div className="bg-[#F8FBFF] text-[#172B45] rounded-2xl p-3.5 sm:p-4 border border-[#D4E1F0] shadow-[0_14px_34px_rgba(15,23,42,0.06)] grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          {/* City Hub */}
          <div className="md:col-span-3 flex items-center justify-between gap-2 px-3 py-2.5 bg-[#FFFFFF] border border-[#D4E1F0] rounded-xl">
            <div className="flex items-center gap-2 min-w-0">
              <MapPin size={15} className="text-[#2563EB] shrink-0" />
              <span className="text-xs sm:text-sm font-bold truncate">
                {selectedLocation || "All Hubs"}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsMapModalOpen(true)}
              className="text-[11px] font-bold text-[#2563EB] hover:underline shrink-0 cursor-pointer"
            >
              Change
            </button>
          </div>

          {/* Schedule Pill */}
          <div className="md:col-span-4 flex items-center gap-2 px-3 py-2.5 bg-[#FFFFFF] border border-[#D4E1F0] rounded-xl text-xs">
            <Calendar size={14} className="text-[#2563EB] shrink-0" />
            <span className="font-semibold text-[#172B45] truncate tabular-nums">
              {formatDisplayDateTime(pickupAt)} – {formatDisplayDateTime(returnAt)} (
              {formatDurationLabel(durationHours)})
            </span>
          </div>

          {/* Model / Search Query */}
          <div className="md:col-span-3 relative">
            <label htmlFor="explore-search-input" className="sr-only">
              Search model, brand or locality
            </label>
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#52677F]"
            />
            <input
              id="explore-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search model or area..."
              className="w-full pl-8 pr-3 py-2.5 bg-[#FFFFFF] border border-[#D4E1F0] rounded-xl text-xs font-medium text-[#172B45] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          {/* Modify Search / GPS Button */}
          <div className="md:col-span-2 flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate("/rentals")}
              className="flex-1 py-2.5 px-3 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold rounded-xl shadow-[0_6px_16px_rgba(37,99,235,0.2)] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Search size={13} />
              <span>Modify</span>
            </button>
            <button
              type="button"
              onClick={handleDetectGps}
              aria-label="Use current GPS location"
              className="p-2.5 bg-[#FFFFFF] hover:bg-[#EAF2FC] border border-[#D4E1F0] rounded-xl text-[#172B45] cursor-pointer transition-colors"
            >
              <Crosshair
                size={14}
                className={isDetectingGps ? "animate-spin text-[#2563EB]" : "text-[#52677F]"}
              />
            </button>
          </div>
        </div>
      </PageBanner>

      {/* Main Content Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 pt-6">
        {/* City Quick Switch Pills & Mobile Filter Trigger */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-[#52677F]">City Hubs:</span>
            {["Panaji, Goa", "Calangute, Goa", "Dehradun", "Indiranagar, Bengaluru"].map(
              (hub) => {
                const active = selectedLocation.toLowerCase().includes(hub.split(",")[0].toLowerCase());
                return (
                  <button
                    key={hub}
                    type="button"
                    onClick={() => setSelectedLocation(hub)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? "bg-[#2563EB] text-white shadow-[0_6px_14px_rgba(37,99,235,0.22)]"
                        : "bg-white hover:bg-[#F0F6FF] text-[#172B45] border border-[#D4E1F0]"
                    }`}
                  >
                    {hub}
                  </button>
                );
              }
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="lg:hidden px-3.5 py-2 bg-[#F8FBFF] border border-[#D4E1F0] rounded-xl text-xs font-bold text-[#172B45] flex items-center gap-1.5 cursor-pointer"
          >
            <SlidersHorizontal size={14} className="text-[#2563EB]" />
            <span>{mobileFiltersOpen ? "Hide Filters" : "Filters"}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Filter Sidebar (Mountain Breeze Panel) */}
          <aside
            className={`lg:col-span-3 bg-[#F8FBFF] rounded-2xl border border-[#D4E1F0] p-5 shadow-[0_8px_24px_rgba(15,23,42,0.04)] space-y-5 lg:sticky lg:top-20 ${
              mobileFiltersOpen ? "block" : "hidden lg:block"
            }`}
          >
            <div className="flex items-center justify-between border-b border-[#D4E1F0] pb-3">
              <h2 className="font-heading font-bold text-base text-[#172B45] flex items-center gap-2">
                <SlidersHorizontal size={15} className="text-[#2563EB]" />
                <span>Filters</span>
              </h2>
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-xs font-bold text-[#2563EB] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw size={12} /> Clear All
              </button>
            </div>

            {/* Vehicle Type */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold text-[#172B45] uppercase tracking-wider">
                Vehicle Type
              </h3>
              <div className="space-y-1.5 text-xs">
                {[
                  { id: "all", label: "All Vehicles" },
                  { id: "scooty", label: "Scooties (Activa, Ather)" },
                  { id: "bike", label: "Bikes (Hunter, Duke)" },
                  { id: "car", label: "Cars & SUVs (Thar, Creta)" },
                ].map((opt) => (
                  <label
                    key={opt.id}
                    className="flex items-center gap-2.5 cursor-pointer py-1 text-[#172B45]"
                  >
                    <input
                      type="radio"
                      name="vehicle-type-filter"
                      checked={selectedType === opt.id}
                      onChange={() => setSelectedType(opt.id)}
                      className="accent-[#2563EB] w-4 h-4"
                    />
                    <span className={selectedType === opt.id ? "font-bold" : "font-medium"}>
                      {opt.label}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Price per Day */}
            <div className="space-y-2 pt-3 border-t border-[#E2E8F0]">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#172B45] uppercase tracking-wider">
                  Price per Day
                </span>
                <span className="font-bold text-[#2563EB] tabular-nums">
                  Up to {formatINR(maxPrice)}
                </span>
              </div>
              <input
                type="range"
                min={300}
                max={3000}
                step={100}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                aria-label="Maximum daily price filter"
                className="w-full accent-[#2563EB]"
              />
              <div className="flex justify-between text-[11px] text-[#64748B] tabular-nums">
                <span>₹300</span>
                <span>₹3,000+</span>
              </div>
            </div>

            {/* Transmission */}
            <div className="space-y-2 pt-3 border-t border-[#E2E8F0]">
              <label
                htmlFor="explore-trans"
                className="block text-xs font-bold text-[#172B45] uppercase tracking-wider"
              >
                Transmission
              </label>
              <select
                id="explore-trans"
                value={transmissionFilter}
                onChange={(e) => setTransmissionFilter(e.target.value)}
                className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-xs font-semibold text-[#172B45]"
              >
                <option value="all">All Transmissions</option>
                <option value="Automatic">Automatic</option>
                <option value="Manual">Manual / Geared</option>
              </select>
            </div>

            {/* Fuel Type */}
            <div className="space-y-2 pt-3 border-t border-[#E2E8F0]">
              <label
                htmlFor="explore-fuel"
                className="block text-xs font-bold text-[#172B45] uppercase tracking-wider"
              >
                Fuel Type
              </label>
              <select
                id="explore-fuel"
                value={fuelFilter}
                onChange={(e) => setFuelFilter(e.target.value)}
                className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-xs font-semibold text-[#172B45]"
              >
                <option value="all">All Fuel Types</option>
                <option value="Petrol">Petrol</option>
                <option value="Diesel">Diesel</option>
                <option value="Electric">Electric</option>
              </select>
            </div>

            {/* Trust & Availability Toggles */}
            <div className="space-y-2.5 pt-3 border-t border-[#E2E8F0] text-xs">
              <span className="block font-bold text-[#172B45] uppercase tracking-wider">
                Partner Standards
              </span>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hubXOnly}
                  onChange={(e) => setHubXOnly(e.target.checked)}
                  className="accent-[#2563EB] w-4 h-4 rounded"
                />
                <span className="font-medium flex items-center gap-1">
                  <Sparkles size={12} className="text-[#2563EB]" /> HubX Verified Only
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={availableOnly}
                  onChange={(e) => setAvailableOnly(e.target.checked)}
                  className="accent-[#16A34A] w-4 h-4 rounded"
                />
                <span className="font-medium">Available for Window Only</span>
              </label>

              <div>
                <label htmlFor="explore-trust" className="text-[11px] font-semibold text-[#64748B] block mb-1">
                  Min Trust Score:
                </label>
                <select
                  id="explore-trust"
                  value={minTrustScore}
                  onChange={(e) => setMinTrustScore(parseFloat(e.target.value))}
                  className="w-full px-2.5 py-1.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-xs font-semibold"
                >
                  <option value={0}>Any Score</option>
                  <option value={8.5}>8.5+ Verified</option>
                  <option value={9}>9.0+ Top Rated</option>
                  <option value={9.3}>9.3+ Elite</option>
                </select>
              </div>
            </div>
          </aside>

          {/* Center / Right Content Area */}
          <div className="lg:col-span-9 space-y-5">
            {/* Results Bar: Count, Category Pills, Sort & Map Toggle */}
            <div className="bg-white rounded-2xl border border-[#D4E1F0] p-4 shadow-[0_4px_18px_rgba(15,23,42,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h2 className="font-heading font-bold text-lg text-[#172B45] tabular-nums">
                  {vehicles.length} {vehicles.length === 1 ? "Vehicle" : "Vehicles"} Available
                </h2>
                <p className="text-xs text-[#52677F]">
                  {selectedLocation} · {shops.length} verified partner{" "}
                  {shops.length === 1 ? "garage" : "garages"}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 bg-[#F0F6FF] p-1 rounded-xl border border-[#D4E1F0]">
                  {[
                    { id: "all", label: "All" },
                    { id: "scooty", label: "Scooters" },
                    { id: "bike", label: "Bikes" },
                    { id: "car", label: "Cars" },
                  ].map((pill) => (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => setSelectedType(pill.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        selectedType === pill.id
                          ? "bg-[#2563EB] text-white"
                          : "text-[#52677F] hover:text-[#172B45]"
                      }`}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>

                <select
                  aria-label="Sort rental vehicles"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="px-3 py-1.5 bg-[#F8FBFF] border border-[#D4E1F0] rounded-xl text-xs font-semibold text-[#172B45]"
                >
                  <option value="recommended">Sort: Recommended</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="rating_desc">Top Rated</option>
                  <option value="distance_asc">Nearest Hub</option>
                </select>

                <button
                  type="button"
                  onClick={() => setViewMode((m) => (m === "list" ? "split" : "list"))}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer transition-colors ${
                    viewMode === "split"
                      ? "bg-[#172B45] border-[#172B45] text-white"
                      : "bg-white border-[#D4E1F0] text-[#172B45] hover:bg-[#F0F6FF]"
                  }`}
                >
                  <Layers size={13} />
                  <span>{viewMode === "split" ? "Hide Map" : "Show Map"}</span>
                </button>
              </div>
            </div>

            {isPreviewFallback && !loading && !error && (
              <div className="bg-blue-50/80 border border-blue-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#172B45]">
                <span className="font-medium">
                  <strong>Frontend Preview Mode:</strong> Displaying curated showcase fleet while backend database connects.
                </span>
                <button
                  type="button"
                  onClick={() => void loadFilteredMarketplace()}
                  className="px-3 py-1.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold rounded-lg transition-colors cursor-pointer"
                >
                  Retry Live API
                </button>
              </div>
            )}

            {loading ? (
              <LoadingSkeletonGrid count={3} />
            ) : error ? (
              <ErrorState
                title="Marketplace Unavailable"
                message={error}
                isDbError
                onRetry={() => void loadFilteredMarketplace()}
              />
            ) : (
              <div
                className={`grid grid-cols-1 ${
                  viewMode === "split" ? "xl:grid-cols-12" : ""
                } gap-6 items-start`}
              >
                {/* Horizontal Card Feed matching Screen 12 / Screen 2 */}
                <div className={`${viewMode === "split" ? "xl:col-span-8" : ""} space-y-4`}>
                  {vehicles.length === 0 ? (
                    <EmptyState
                      title="No vehicles match your filters"
                      description="Try clearing a filter, switching city hubs, or expanding your max daily rate."
                      actionLabel="Reset All Filters"
                      onAction={handleResetFilters}
                    />
                  ) : (
                    vehicles.map((vehicle) => {
                      const isAvailable =
                        vehicle.isBookable !== false &&
                        vehicle.available &&
                        !vehicle.maintenanceMode;
                      const estQuote = calculateClientPricing({
                        durationHours,
                        pricePerHour: vehicle.pricePerHour,
                        pricePerDay: vehicle.pricePerDay,
                        deposit: vehicle.deposit,
                        delivery: false,
                      });
                      const isFav = Boolean(favorites[vehicle.id]);

                      return (
                        <article
                          key={vehicle.id}
                          className="group bg-white rounded-2xl border border-[#D4E1F0] p-4 shadow-[0_4px_18px_rgba(15,23,42,0.04)] hover:shadow-[0_16px_38px_rgba(15,23,42,0.08)] hover:-translate-y-0.5 transition-all duration-200 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center"
                        >
                          {/* Image Thumbnail with Verified Partner + Heart */}
                          <div className="sm:col-span-4 relative aspect-[16/10] sm:aspect-[4/3] rounded-xl overflow-hidden bg-[#F0F6FF]">
                            <img
                              src={resolveVehicleImageSrc(vehicle.images[0], vehicle.model, vehicle.type)}
                              alt={vehicle.model}
                              onError={(e) => handleVehicleImgError(e, vehicle.model, vehicle.type)}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                            {vehicle.shopIsHubX && (
                              <span className="absolute bottom-2.5 left-2.5 bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0] px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 shadow-xs">
                                <CheckCircle2 size={11} /> Verified Partner
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                setFavorites((prev) => ({
                                  ...prev,
                                  [vehicle.id]: !prev[vehicle.id],
                                }))
                              }
                              aria-label={`Save ${vehicle.model} to favorites`}
                              className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/95 text-[#172B45] flex items-center justify-center shadow-xs hover:scale-105 transition-transform cursor-pointer"
                            >
                              <Heart
                                size={14}
                                className={
                                  isFav ? "fill-[#DC2626] text-[#DC2626]" : "text-[#64748B]"
                                }
                              />
                            </button>
                          </div>

                          {/* Center Info */}
                          <div className="sm:col-span-5 space-y-2.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-heading font-bold text-base sm:text-lg text-[#172B45] truncate">
                                <button
                                  type="button"
                                  onClick={() => navigate(`/vehicle/${vehicle.id}`)}
                                  className="hover:text-[#2563EB] transition-colors text-left cursor-pointer"
                                >
                                  {vehicle.model}
                                </button>
                              </h3>
                              <span className="px-2 py-0.5 rounded-md bg-[#EAF2FC] text-[#2563EB] text-[10px] font-bold uppercase">
                                {vehicle.type}
                              </span>
                            </div>

                            <p className="text-xs text-[#64748B] flex items-center gap-1.5 truncate">
                              <MapPin size={12} className="text-[#2563EB] shrink-0" />
                              <span className="truncate">
                                {vehicle.shopName} · {vehicle.shopArea}
                                {typeof vehicle.distanceKm === "number"
                                  ? ` (${vehicle.distanceKm} km)`
                                  : ""}
                              </span>
                            </p>

                            <div className="grid grid-cols-2 gap-y-1.5 gap-x-3 text-xs text-[#475569] pt-1">
                              <span className="flex items-center gap-1.5">
                                <Fuel size={13} className="text-[#64748B]" /> {vehicle.fuel}
                              </span>
                              <span className="flex items-center gap-1.5">
                                <Gauge size={13} className="text-[#64748B]" /> {vehicle.mileage}
                              </span>
                              <span className="flex items-center gap-1.5">
                                <Settings2 size={13} className="text-[#64748B]" />{" "}
                                {vehicle.transmission}
                              </span>
                              <span className="flex items-center gap-1.5">
                                <Star size={13} className="text-amber-500 fill-amber-500" />
                                {vehicle.rating.toFixed(1)} ({vehicle.totalTrips} trips)
                              </span>
                            </div>

                            {vehicle.dynamicPriceTag && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#15803D] bg-green-50 border border-green-200 px-2.5 py-0.5 rounded-full">
                                <ShieldCheck size={12} /> {vehicle.dynamicPriceTag}
                              </span>
                            )}
                          </div>

                          {/* Right Price + CTA */}
                          <div className="sm:col-span-3 bg-[#F8FBFF] rounded-xl border border-[#D4E1F0] p-3.5 flex sm:flex-col items-center sm:items-end justify-between gap-3 w-full">
                            <div className="sm:text-right">
                              <div className="flex items-baseline sm:justify-end gap-1">
                                <span className="font-heading font-extrabold text-xl text-[#172B45] tabular-nums">
                                  {formatINR(vehicle.pricePerDay)}
                                </span>
                                <span className="text-xs text-[#52677F]">/ day</span>
                              </div>
                              <p className="text-[11px] text-[#52677F] tabular-nums">
                                {formatINR(vehicle.pricePerHour)}/hr · Est.{" "}
                                <strong className="text-[#172B45]">
                                  {formatINR(estQuote.baseAmount)}
                                </strong>
                              </p>
                              <p className="text-[10px] text-[#64748B] tabular-nums mt-0.5">
                                Deposit {formatINR(vehicle.deposit)}
                              </p>
                            </div>

                            <div className="flex sm:flex-col gap-2 w-auto sm:w-full">
                              <button
                                type="button"
                                disabled={!isAvailable}
                                onClick={() => navigate(`/book/${vehicle.id}`)}
                                className="px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                              >
                                <span>{isAvailable ? "Book Now" : "Reserved"}</span>
                                <ArrowRight size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => navigate(`/vehicle/${vehicle.id}`)}
                                className="px-3 py-1.5 bg-[#FFFFFF] hover:bg-[#EAF2FC] border border-[#D4E1F0] text-[#172B45] text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                              >
                                View Details
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>

                {/* Sticky Right Map + Why Ride with RideHub Sidebar (matching Screen 2) */}
                {viewMode === "split" && (
                  <aside className="xl:col-span-4 space-y-4 xl:sticky xl:top-20">
                    <div className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden shadow-xs">
                      <div className="px-4 py-3 bg-[#172B45] text-white flex items-center justify-between text-xs">
                        <span className="font-bold flex items-center gap-1.5">
                          <MapPin size={14} className="text-[#60A5FA]" />
                          {selectedLocation || "Regional Hubs"}
                        </span>
                        <span className="text-[11px] bg-white/15 px-2 py-0.5 rounded-full font-semibold">
                          {shops.length} Hub(s)
                        </span>
                      </div>

                      <div className="h-[240px]">
                        <LiveMap
                          center={mapCenter}
                          zoom={12}
                          shopLocation={
                            selectedShopObj
                              ? { lat: selectedShopObj.lat, lng: selectedShopObj.lng }
                              : mapCenter
                          }
                          shopName={selectedShopObj?.name || selectedLocation}
                          height="100%"
                        />
                      </div>

                      <div className="p-3 space-y-2 border-t border-[#E2E8F0]">
                        {shops.map((shop) => (
                          <div
                            key={shop.id}
                            className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs ${
                              activeShopPin === shop.id
                                ? "bg-[#EAF2FC] border-[#2563EB]"
                                : "bg-[#F8FAFC] border-[#E2E8F0]"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => setActiveShopPin(shop.id)}
                              className="text-left flex-1 min-w-0 cursor-pointer"
                            >
                              <p className="font-bold text-[#172B45] truncate">{shop.name}</p>
                              <p className="text-[11px] text-[#64748B] truncate">
                                {shop.area}, {shop.city}
                              </p>
                            </button>
                            <button
                              type="button"
                              onClick={() => navigate(`/shop/${shop.id}`)}
                              className="px-2.5 py-1 bg-[#172B45] text-white text-[11px] font-semibold rounded-lg shrink-0 cursor-pointer"
                            >
                              Inspect
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="bg-[#EAF2FF] rounded-2xl border border-[#D4E3FC] p-5 space-y-3 text-xs">
                      <h3 className="font-heading font-bold text-sm text-[#172B45] flex items-center gap-2">
                        <Car size={16} className="text-[#2563EB]" />
                        <span>Why Rent with RideHub?</span>
                      </h3>
                      {[
                        "Verified garages & digital walkarounds",
                        "Transparent hourly caps & escrow safety",
                        "Conflict-checked dates & extensions",
                        "24×7 roadside & trip support",
                      ].map((line) => (
                        <div key={line} className="flex items-center gap-2 text-[#172B45]">
                          <CheckCircle2 size={14} className="text-[#16A34A] shrink-0" />
                          <span>{line}</span>
                        </div>
                      ))}
                    </div>
                  </aside>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <LocationMapPickerModal
        isOpen={isMapModalOpen}
        onClose={() => setIsMapModalOpen(false)}
        currentLocation={selectedLocation}
        onSelectLocation={(loc, lat, lng) => {
          setSelectedLocation(loc);
          setCoords({ lat, lng });
        }}
      />
    </div>
  );
};
