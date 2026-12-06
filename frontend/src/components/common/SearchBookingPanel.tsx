import React, { useState, useEffect, useRef } from "react";
import { Compass, Bike, Car, MapPin, Search, Clock, Crosshair, Map, Truck, AlertCircle } from "lucide-react";
import { LocationMapPickerModal, POPULAR_HOTSPOTS } from "./LocationMapPickerModal";
import { useApp } from "../../context/AppContext";
import {
  TIME_SLOTS,
  addHoursToIso,
  combineIstDateAndTimeToIso,
  formatDisplayDateTime,
  formatDurationLabel,
  formatIstDateInput,
  formatIstSlotLabel,
  validateScheduleRange,
} from "../../utils/dateUtils";
import { SearchState } from "../../types";

interface SearchBookingPanelProps {
  onSearch: (filters: SearchState) => void;
  className?: string;
}

export const SearchBookingPanel: React.FC<SearchBookingPanelProps> = ({
  onSearch,
  className = "",
}) => {
  const { vehicles, shops, catalogLoading, searchState, setSearchState } = useApp();

  const [selectedType, setSelectedType] = useState<string>(searchState.vehicleType || "all");
  const [location, setLocation] = useState<string>(searchState.location || "Panaji, Goa");
  const [coords, setCoords] = useState<{ lat?: number; lng?: number }>({
    lat: searchState.lat,
    lng: searchState.lng,
  });
  const [searchQuery, setSearchQuery] = useState<string>(searchState.searchQuery || "");

  const [pickupDate, setPickupDate] = useState<string>(() => formatIstDateInput(searchState.pickupAt));
  const [pickupTime, setPickupTime] = useState<string>(() => formatIstSlotLabel(searchState.pickupAt));
  const [returnDate, setReturnDate] = useState<string>(() => formatIstDateInput(searchState.returnAt));
  const [returnTime, setReturnTime] = useState<string>(() => formatIstSlotLabel(searchState.returnAt));
  const [durationHours, setDurationHours] = useState<number>(searchState.durationHours || 24);
  const [dateError, setDateError] = useState<string | null>(null);

  const [isLocationDropdownOpen, setIsLocationDropdownOpen] = useState(false);
  const [isMapModalOpen, setIsMapModalOpen] = useState(false);
  const [isDetectingGps, setIsDetectingGps] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [todayIst] = useState<string>(() => formatIstDateInput(new Date().toISOString()));

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsLocationDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const recomputeDurationFromInputs = (pDate: string, pTime: string, rDate: string, rTime: string) => {
    const pIso = combineIstDateAndTimeToIso(pDate, pTime);
    const rIso = combineIstDateAndTimeToIso(rDate, rTime);
    if (!pIso || !rIso) {
      setDateError("Pick-up and return date/time must be valid.");
      setDurationHours(0);
      return;
    }
    const check = validateScheduleRange(pIso, rIso);
    if (!check.valid) {
      setDateError(check.error || "Invalid schedule.");
      setDurationHours(0);
      return;
    }
    setDateError(null);
    setDurationHours(check.durationHours);
  };

  const handleQuickDuration = (hours: number) => {
    const pickupIso = combineIstDateAndTimeToIso(pickupDate, pickupTime);
    if (!pickupIso) {
      setDateError("Please select a valid pick-up date and time first.");
      return;
    }
    const nextReturnIso = addHoursToIso(pickupIso, hours);
    const nextReturnDate = formatIstDateInput(nextReturnIso);
    const nextReturnTime = formatIstSlotLabel(nextReturnIso);

    setReturnDate(nextReturnDate);
    setReturnTime(nextReturnTime);
    setDurationHours(hours);
    setDateError(null);
  };

  const handleGpsDetect = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsDetectingGps(true);
    setGpsStatus(null);
    if (!("geolocation" in navigator)) {
      setIsDetectingGps(false);
      setLocation("Panaji, Goa");
      setGpsStatus("GPS unavailable — defaulted to Panaji, Goa");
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
        setLocation(nearest.name);
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGpsStatus(`Detected near ${nearest.name}`);
      },
      () => {
        setIsDetectingGps(false);
        setLocation("Panaji, Goa");
        setCoords({ lat: POPULAR_HOTSPOTS[0].lat, lng: POPULAR_HOTSPOTS[0].lng });
        setGpsStatus("GPS permission declined — set to Panaji, Goa");
      },
      { timeout: 4000 }
    );
  };

  // Match preview count using the same city + query logic
  const matchingCount = vehicles.filter((v) => {
    const shop = shops.find((s) => s.id === v.shopId);
    const matchesType = selectedType === "all" || v.type === selectedType;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      v.model.toLowerCase().includes(q) ||
      v.brand.toLowerCase().includes(q) ||
      (shop?.name.toLowerCase().includes(q) ?? false) ||
      (shop?.area.toLowerCase().includes(q) ?? false) ||
      (shop?.city.toLowerCase().includes(q) ?? false);
    const loc = location.trim().toLowerCase();
    let matchesLoc = true;
    if (loc && shop) {
      const cityMatch = ["goa", "dehradun", "bengaluru"].find((c) => loc.includes(c));
      if (cityMatch && shop.city.toLowerCase() !== cityMatch) matchesLoc = false;
    }
    return matchesType && matchesQuery && matchesLoc;
  }).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const pickupAt = combineIstDateAndTimeToIso(pickupDate, pickupTime);
    const returnAt = combineIstDateAndTimeToIso(returnDate, returnTime);
    if (!pickupAt || !returnAt) {
      setDateError("Please choose valid pick-up and drop-off dates and times.");
      return;
    }
    const validation = validateScheduleRange(pickupAt, returnAt);
    if (!validation.valid) {
      setDateError(validation.error || "Invalid schedule.");
      return;
    }

    const nextState: SearchState = {
      vehicleType: selectedType,
      location: location.trim(),
      lat: coords.lat,
      lng: coords.lng,
      pickupAt,
      returnAt,
      durationHours: validation.durationHours,
      searchQuery: searchQuery.trim(),
    };
    setSearchState(nextState);
    onSearch(nextState);
  };

  const pickupPreviewIso = combineIstDateAndTimeToIso(pickupDate, pickupTime);
  const returnPreviewIso = combineIstDateAndTimeToIso(returnDate, returnTime);

  return (
    <div className={`bg-white rounded-2xl p-4 sm:p-6 text-[#0F172A] border border-[#E2E8F0] shadow-lg relative z-20 ${className}`}>
      {/* Category Tabs */}
      <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-[#E2E8F0]">
        {[
          { id: "all", label: "All Vehicles", icon: Compass },
          { id: "scooty", label: "Scooties (Activa, Ather)", icon: Bike },
          { id: "bike", label: "Motorcycles (Hunter, Duke)", icon: Bike },
          { id: "car", label: "Cars & SUVs (Thar, Creta)", icon: Car },
        ].map((tab) => {
          const Icon = tab.icon;
          const isSelected = selectedType === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedType(tab.id)}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors flex items-center gap-2 cursor-pointer ${
                isSelected
                  ? "bg-[#2563EB] text-white shadow-xs"
                  : "bg-[#F8FAFC] hover:bg-slate-100 text-[#0F172A] border border-[#E2E8F0]"
              }`}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
          {/* Pickup Location */}
          <div className="lg:col-span-4 relative" ref={dropdownRef}>
            <div className="h-full p-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl flex flex-col justify-between gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="hero-pickup-location"
                  className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] flex items-center gap-1.5"
                >
                  <MapPin size={13} className="text-[#2563EB]" /> Pickup Location
                </label>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleGpsDetect}
                    className="text-[#2563EB] hover:text-[#1D4ED8] font-semibold text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <Crosshair size={12} className={isDetectingGps ? "animate-spin" : ""} />
                    <span>{isDetectingGps ? "Locating..." : "GPS"}</span>
                  </button>
                  <span className="text-slate-300">|</span>
                  <button
                    type="button"
                    onClick={() => setIsMapModalOpen(true)}
                    className="text-[#2563EB] hover:text-[#1D4ED8] font-semibold text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <Map size={12} />
                    <span>Map Picker</span>
                  </button>
                </div>
              </div>

              <input
                id="hero-pickup-location"
                type="text"
                value={location}
                onChange={(e) => {
                  setLocation(e.target.value);
                  setIsLocationDropdownOpen(true);
                }}
                onFocus={() => setIsLocationDropdownOpen(true)}
                placeholder="City, beach, or hub (e.g. Calangute, Goa)..."
                className="w-full bg-transparent text-sm font-heading font-bold text-[#0F172A] focus:outline-none placeholder:text-[#64748B]/70"
              />

              <p className="text-[11px] text-[#64748B] truncate">
                {gpsStatus || "Goa, Dehradun & Bengaluru verified hubs"}
              </p>
            </div>

            {isLocationDropdownOpen && (
              <div className="absolute left-0 right-0 top-full mt-1.5 bg-white rounded-xl shadow-xl border border-[#E2E8F0] p-2 z-50 max-h-64 overflow-y-auto">
                <div className="px-3 py-1 text-[10px] font-bold text-[#64748B] uppercase tracking-wider border-b border-[#E2E8F0] flex justify-between">
                  <span>Active Hubs</span>
                  <span className="text-[#2563EB]">{POPULAR_HOTSPOTS.length} Locations</span>
                </div>
                <div className="py-1 space-y-1">
                  {POPULAR_HOTSPOTS.filter(
                    (l) =>
                      l.name.toLowerCase().includes(location.toLowerCase()) ||
                      l.address.toLowerCase().includes(location.toLowerCase()) ||
                      l.city.toLowerCase().includes(location.toLowerCase())
                  ).map((item) => (
                    <button
                      type="button"
                      key={item.name}
                      onClick={() => {
                        setLocation(item.name);
                        setCoords({ lat: item.lat, lng: item.lng });
                        setGpsStatus(item.address);
                        setIsLocationDropdownOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#F8FAFC] cursor-pointer flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <MapPin size={13} className="text-[#2563EB] shrink-0" />
                        <div className="min-w-0">
                          <p className="font-semibold text-[#0F172A] truncate">{item.name}</p>
                          <p className="text-[11px] text-[#64748B] truncate">{item.address}</p>
                        </div>
                      </div>
                      <span className="text-[10px] font-semibold bg-[#F8FAFC] border border-[#E2E8F0] text-[#64748B] px-1.5 py-0.5 rounded shrink-0">
                        {item.tag}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Dates & Time */}
          <div className="lg:col-span-5 p-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] flex items-center gap-1.5">
                <Clock size={13} className="text-[#2563EB]" /> Schedule (IST)
              </span>
              <span
                className={`text-[11px] font-bold px-2 py-0.5 rounded border tabular-nums ${
                  dateError
                    ? "bg-red-50 border-red-200 text-[#DC2626]"
                    : "bg-green-50 border-green-200 text-[#16A34A]"
                }`}
              >
                {dateError ? "Invalid Dates" : formatDurationLabel(durationHours)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="bg-white p-2.5 rounded-lg border border-[#E2E8F0] space-y-1">
                <label htmlFor="hero-pickup-date" className="text-[10px] font-bold text-[#64748B] uppercase block">
                  Pick-up Date & Time
                </label>
                <input
                  id="hero-pickup-date"
                  type="date"
                  value={pickupDate}
                  min={todayIst}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPickupDate(val);
                    recomputeDurationFromInputs(val, pickupTime, returnDate, returnTime);
                  }}
                  className="w-full bg-transparent text-xs font-bold text-[#0F172A] focus:outline-none tabular-nums"
                />
                <label htmlFor="hero-pickup-time" className="sr-only">
                  Pick-up Time
                </label>
                <select
                  id="hero-pickup-time"
                  value={pickupTime}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPickupTime(val);
                    recomputeDurationFromInputs(pickupDate, val, returnDate, returnTime);
                  }}
                  className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded text-[11px] font-semibold text-[#0F172A] px-1.5 py-1 tabular-nums"
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={`p-${slot}`} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-white p-2.5 rounded-lg border border-[#E2E8F0] space-y-1">
                <label htmlFor="hero-return-date" className="text-[10px] font-bold text-[#64748B] uppercase block">
                  Drop-off Date & Time
                </label>
                <input
                  id="hero-return-date"
                  type="date"
                  value={returnDate}
                  min={pickupDate || todayIst}
                  onChange={(e) => {
                    const val = e.target.value;
                    setReturnDate(val);
                    recomputeDurationFromInputs(pickupDate, pickupTime, val, returnTime);
                  }}
                  className="w-full bg-transparent text-xs font-bold text-[#0F172A] focus:outline-none tabular-nums"
                />
                <label htmlFor="hero-return-time" className="sr-only">
                  Drop-off Time
                </label>
                <select
                  id="hero-return-time"
                  value={returnTime}
                  onChange={(e) => {
                    const val = e.target.value;
                    setReturnTime(val);
                    recomputeDurationFromInputs(pickupDate, pickupTime, returnDate, val);
                  }}
                  className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded text-[11px] font-semibold text-[#0F172A] px-1.5 py-1 tabular-nums"
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={`r-${slot}`} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Search Query & CTA */}
          <div className="lg:col-span-3 p-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl flex flex-col justify-between gap-2">
            <label
              htmlFor="hero-search-query"
              className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] flex items-center gap-1.5"
            >
              <Search size={13} className="text-[#2563EB]" /> Model, Brand or Garage
            </label>

            <input
              id="hero-search-query"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="e.g. Thar, Activa, Calangute..."
              className="w-full bg-white px-3 py-2 border border-[#E2E8F0] rounded-lg text-xs font-medium text-[#0F172A] placeholder:text-[#64748B]/70 focus:outline-none focus:border-[#2563EB]"
            />

            <button
              type="submit"
              disabled={Boolean(dateError)}
              className="w-full py-2.5 px-3 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 disabled:cursor-not-allowed text-white font-heading font-bold text-sm rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
            >
              <span>Find Available Rides</span>
              {!catalogLoading && vehicles.length > 0 && (
                <span className="bg-white/20 text-white text-[11px] px-2 py-0.5 rounded tabular-nums font-bold">
                  {matchingCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {dateError && (
          <div role="alert" className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-[#DC2626] flex items-center gap-2">
            <AlertCircle size={15} className="shrink-0" />
            <span>{dateError}</span>
          </div>
        )}

        {/* Quick Duration Chips (flex-wrap so mobile 360px never clips labels) */}
        <div className="pt-3 border-t border-[#E2E8F0] flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-[#64748B] uppercase tracking-wider mr-1">
              Quick Duration:
            </span>
            {[
              { label: "4 Hours", hours: 4 },
              { label: "8 Hours", hours: 8 },
              { label: "1 Day (24h)", hours: 24 },
              { label: "2 Days", hours: 48 },
              { label: "3 Days", hours: 72 },
              { label: "1 Week", hours: 168 },
            ].map((chip) => {
              const isSelected = durationHours === chip.hours && !dateError;
              return (
                <button
                  key={chip.hours}
                  type="button"
                  onClick={() => handleQuickDuration(chip.hours)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                    isSelected
                      ? "bg-[#0F172A] text-white"
                      : "bg-[#F8FAFC] hover:bg-slate-100 text-[#0F172A] border border-[#E2E8F0]"
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          <div className="text-xs text-[#64748B] flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[#2563EB] font-medium">
              <Truck size={13} /> Doorstep delivery from +₹99
            </span>
            {pickupPreviewIso && returnPreviewIso && !dateError && (
              <>
                <span className="text-slate-300">|</span>
                <span className="tabular-nums font-medium text-[#0F172A]">
                  {formatDisplayDateTime(pickupPreviewIso)} → {formatDisplayDateTime(returnPreviewIso)}
                </span>
              </>
            )}
          </div>
        </div>
      </form>

      <LocationMapPickerModal
        isOpen={isMapModalOpen}
        onClose={() => setIsMapModalOpen(false)}
        currentLocation={location}
        onSelectLocation={(selectedLoc, lat, lng) => {
          setLocation(selectedLoc);
          setCoords({ lat, lng });
          setGpsStatus("Selected from map picker");
        }}
      />
    </div>
  );
};
