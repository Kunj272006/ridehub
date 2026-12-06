import React, { useState, useEffect, useRef } from "react";
import {
  Car,
  KeyRound,
  MapPin,
  Calendar,
  ArrowRight,
  Crosshair,
  Map,
  ChevronDown,
  AlertCircle,
  Bike,
} from "lucide-react";
import { LocationMapPickerModal, POPULAR_HOTSPOTS } from "./LocationMapPickerModal";
import { useApp } from "../../context/AppContext";
import {
  TIME_SLOTS,
  addHoursToIso,
  combineIstDateAndTimeToIso,
  formatDisplayDateTime,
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
  const { searchState, setSearchState } = useApp();

  const [modeTab, setModeTab] = useState<"ride" | "rental">("ride");
  const [selectedType, setSelectedType] = useState<string>(searchState.vehicleType || "all");
  const [location, setLocation] = useState<string>(searchState.location || "");
  const [destination, setDestination] = useState<string>(searchState.searchQuery || "");
  const [coords, setCoords] = useState<{ lat?: number; lng?: number }>({
    lat: searchState.lat,
    lng: searchState.lng,
  });

  const [pickupDate, setPickupDate] = useState<string>(() => formatIstDateInput(searchState.pickupAt));
  const [pickupTime, setPickupTime] = useState<string>(() => formatIstSlotLabel(searchState.pickupAt));
  const [returnDate, setReturnDate] = useState<string>(() => formatIstDateInput(searchState.returnAt));
  const [returnTime, setReturnTime] = useState<string>(() => formatIstSlotLabel(searchState.returnAt));
  const [pickupPresetLabel, setPickupPresetLabel] = useState<string>("Now");
  const [durationHours, setDurationHours] = useState<number>(searchState.durationHours || 24);
  const [dateError, setDateError] = useState<string | null>(null);

  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [isMapModalOpen, setIsMapModalOpen] = useState(false);
  const [isDetectingGps, setIsDetectingGps] = useState(false);

  const locationRef = useRef<HTMLDivElement>(null);
  const scheduleRef = useRef<HTMLDivElement>(null);
  const [todayIst] = useState<string>(() => formatIstDateInput(new Date().toISOString()));

  useEffect(() => {
    const onOutsideClick = (event: MouseEvent) => {
      if (locationRef.current && !locationRef.current.contains(event.target as Node)) {
        setIsLocationOpen(false);
      }
      if (scheduleRef.current && !scheduleRef.current.contains(event.target as Node)) {
        setIsScheduleOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutsideClick);
    return () => document.removeEventListener("mousedown", onOutsideClick);
  }, []);

  const recomputeDurationFromInputs = (
    pDate: string,
    pTime: string,
    rDate: string,
    rTime: string
  ) => {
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
    const pIso = combineIstDateAndTimeToIso(pickupDate, pickupTime);
    if (!pIso) return;
    const nextRetIso = addHoursToIso(pIso, hours);
    setReturnDate(formatIstDateInput(nextRetIso));
    setReturnTime(formatIstSlotLabel(nextRetIso));
    setDurationHours(hours);
    setDateError(null);
  };

  const handleGpsDetect = () => {
    setIsDetectingGps(true);
    if (!("geolocation" in navigator)) {
      setIsDetectingGps(false);
      setLocation("Panaji, Goa");
      setIsLocationOpen(false);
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
        setIsLocationOpen(false);
      },
      () => {
        setIsDetectingGps(false);
        setLocation("Panaji, Goa");
        setIsLocationOpen(false);
      },
      { timeout: 6000 }
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setDateError(null);

    const pickupAt = combineIstDateAndTimeToIso(pickupDate, pickupTime);
    const returnAt = combineIstDateAndTimeToIso(returnDate, returnTime);
    if (!pickupAt || !returnAt) {
      setDateError("Please choose valid pick-up and return dates/times.");
      return;
    }
    const check = validateScheduleRange(pickupAt, returnAt);
    if (!check.valid) {
      setDateError(check.error || "Invalid schedule.");
      return;
    }

    const nextState: SearchState = {
      vehicleType: modeTab === "rental" ? selectedType : "all",
      location: location.trim() || "Panaji, Goa",
      lat: coords.lat,
      lng: coords.lng,
      pickupAt,
      returnAt,
      durationHours: check.durationHours,
      searchQuery: destination.trim(),
    };
    setSearchState(nextState);
    onSearch(nextState);
  };

  const pickupPreviewIso = combineIstDateAndTimeToIso(pickupDate, pickupTime);

  return (
    <div
      className={`bg-white rounded-2xl text-[#0A213F] shadow-2xl border border-white/80 relative z-20 ${className}`}
    >
      {/* Top 2 Split Mode Tabs matching 1.png */}
      <div className="grid grid-cols-2 border-b border-slate-200 rounded-t-2xl overflow-hidden bg-[#F8FAFC]/70">
        <button
          type="button"
          onClick={() => setModeTab("ride")}
          className={`flex items-center justify-center gap-3 px-4 py-4 text-left transition-all cursor-pointer border-b-2 ${
            modeTab === "ride"
              ? "bg-white border-[#1A6BFF] text-[#0A213F]"
              : "border-transparent text-[#64748B] hover:bg-white/60"
          }`}
        >
          <span
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              modeTab === "ride" ? "bg-[#EFF6FF] text-[#1A6BFF]" : "bg-slate-100 text-[#64748B]"
            }`}
          >
            <Car size={18} />
          </span>
          <span className="min-w-0">
            <span className="block font-heading font-bold text-sm sm:text-base leading-tight">
              Book a Ride
            </span>
            <span className="block text-[11px] sm:text-xs text-[#64748B] truncate">
              With a professional driver
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => setModeTab("rental")}
          className={`flex items-center justify-center gap-3 px-4 py-4 text-left border-l border-slate-200 transition-all cursor-pointer border-b-2 ${
            modeTab === "rental"
              ? "bg-white border-[#1A6BFF] text-[#0A213F]"
              : "border-transparent text-[#64748B] hover:bg-white/60"
          }`}
        >
          <span
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              modeTab === "rental" ? "bg-[#EFF6FF] text-[#1A6BFF]" : "bg-slate-100 text-[#64748B]"
            }`}
          >
            <KeyRound size={18} />
          </span>
          <span className="min-w-0">
            <span className="block font-heading font-bold text-sm sm:text-base leading-tight">
              Rent a Vehicle
            </span>
            <span className="block text-[11px] sm:text-xs text-[#64748B] truncate">
              Drive on your own
            </span>
          </span>
        </button>
      </div>

      {/* Horizontal Search Input Bar matching 1.png */}
      <form onSubmit={handleSubmit} className="p-3.5 sm:p-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-stretch">
          {/* Pickup location */}
          <div ref={locationRef} className="md:col-span-4 relative">
            <div className="h-full min-h-[52px] px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/80 focus-within:bg-white focus-within:border-[#1A6BFF] flex items-center gap-2.5 transition-colors">
              <MapPin size={17} className="text-[#1A6BFF] shrink-0" />
              <div className="min-w-0 flex-1">
                <label htmlFor="hero-pickup-location" className="sr-only">
                  Pickup location
                </label>
                <input
                  id="hero-pickup-location"
                  type="text"
                  value={location}
                  onFocus={() => setIsLocationOpen(true)}
                  onChange={(e) => {
                    setLocation(e.target.value);
                    setIsLocationOpen(true);
                  }}
                  placeholder="Pickup location"
                  className="w-full bg-transparent text-sm font-medium text-[#0A213F] placeholder:text-[#64748B] focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => setIsLocationOpen((o) => !o)}
                aria-label="Open pickup hub suggestions"
                className="text-[#64748B] hover:text-[#1A6BFF] cursor-pointer p-1"
              >
                <ChevronDown size={15} />
              </button>
            </div>

            {isLocationOpen && (
              <div className="absolute left-0 right-0 top-14 bg-white border border-[#E2E8F0] rounded-xl shadow-2xl p-2 z-50 space-y-1">
                <div className="flex items-center gap-1.5 px-2 py-1 border-b border-slate-100">
                  <button
                    type="button"
                    onClick={handleGpsDetect}
                    className="flex-1 text-left text-[11px] font-semibold text-[#1A6BFF] hover:bg-blue-50 px-2 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer"
                  >
                    <Crosshair size={13} className={isDetectingGps ? "animate-spin" : ""} />
                    <span>{isDetectingGps ? "Detecting GPS..." : "Use current GPS"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsLocationOpen(false);
                      setIsMapModalOpen(true);
                    }}
                    className="text-[11px] font-semibold text-[#0A213F] hover:bg-slate-100 px-2.5 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer"
                  >
                    <Map size={13} /> Map
                  </button>
                </div>
                {POPULAR_HOTSPOTS.map((spot) => (
                  <button
                    key={spot.name}
                    type="button"
                    onClick={() => {
                      setLocation(spot.name);
                      setCoords({ lat: spot.lat, lng: spot.lng });
                      setIsLocationOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[#F2F6FC] flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div>
                      <p className="text-xs font-bold text-[#0A213F]">{spot.name}</p>
                      <p className="text-[11px] text-[#64748B] truncate">{spot.address}</p>
                    </div>
                    <span className="text-[10px] font-bold text-[#1A6BFF] bg-blue-50 px-2 py-0.5 rounded-full shrink-0">
                      {spot.tag}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Field 2: Destination (Book a Ride) OR Vehicle Category (Rent a Vehicle) */}
          {modeTab === "ride" ? (
            <div className="md:col-span-3">
              <div className="h-full min-h-[52px] px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/80 focus-within:bg-white focus-within:border-[#1A6BFF] flex items-center gap-2.5 transition-colors">
                <MapPin size={17} className="text-[#1A6BFF] shrink-0" />
                <label htmlFor="hero-destination" className="sr-only">
                  Destination
                </label>
                <input
                  id="hero-destination"
                  type="text"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="Destination"
                  className="w-full bg-transparent text-sm font-medium text-[#0A213F] placeholder:text-[#64748B] focus:outline-none"
                />
              </div>
            </div>
          ) : (
            <div className="md:col-span-3">
              <div className="h-full min-h-[52px] px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/80 focus-within:bg-white focus-within:border-[#1A6BFF] flex items-center gap-2.5 transition-colors">
                <Bike size={17} className="text-[#1A6BFF] shrink-0" />
                <div className="min-w-0 flex-1">
                  <label htmlFor="hero-vehicle-type" className="block text-[10px] font-bold text-[#64748B] leading-none">
                    Vehicle Type
                  </label>
                  <select
                    id="hero-vehicle-type"
                    value={selectedType}
                    onChange={(e) => setSelectedType(e.target.value)}
                    className="w-full bg-transparent text-xs sm:text-sm font-bold text-[#0A213F] focus:outline-none cursor-pointer"
                  >
                    <option value="all">All Vehicles</option>
                    <option value="scooty">Scooters (Activa, Ather)</option>
                    <option value="bike">Motorcycles (Hunter, Duke)</option>
                    <option value="car">Cars &amp; SUVs (Thar, Creta)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Field 3: Pickup time / Schedule Popover */}
          <div ref={scheduleRef} className="md:col-span-3 relative">
            <button
              type="button"
              onClick={() => setIsScheduleOpen((o) => !o)}
              className="w-full h-full min-h-[52px] px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/80 hover:bg-white hover:border-[#1A6BFF] flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Calendar size={17} className="text-[#64748B] shrink-0" />
                <span className="min-w-0">
                  <span className="block text-[10px] font-semibold text-[#64748B] leading-tight">
                    {modeTab === "ride" ? "Pickup time" : "Rental window"}
                  </span>
                  <span className="block text-sm font-bold text-[#0A213F] truncate tabular-nums">
                    {modeTab === "ride"
                      ? pickupPresetLabel
                      : pickupPreviewIso
                        ? `${formatDisplayDateTime(pickupPreviewIso)} · ${durationHours}h`
                        : "Select schedule"}
                  </span>
                </span>
              </span>
              <ChevronDown size={15} className="text-[#64748B] shrink-0" />
            </button>

            {isScheduleOpen && (
              <div className="absolute right-0 left-0 sm:left-auto sm:w-80 top-14 bg-white border border-[#E2E8F0] rounded-xl shadow-2xl p-3.5 z-50 space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="hero-pickup-date" className="block text-[10px] font-bold text-[#64748B] uppercase">
                      Pick-up Date
                    </label>
                    <input
                      id="hero-pickup-date"
                      type="date"
                      value={pickupDate}
                      min={todayIst}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPickupDate(val);
                        setPickupPresetLabel("Scheduled");
                        recomputeDurationFromInputs(val, pickupTime, returnDate, returnTime);
                      }}
                      className="w-full mt-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2 py-1 text-xs font-semibold tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="hero-pickup-time" className="block text-[10px] font-bold text-[#64748B] uppercase">
                      Time (IST)
                    </label>
                    <select
                      id="hero-pickup-time"
                      value={pickupTime}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPickupTime(val);
                        setPickupPresetLabel(val);
                        recomputeDurationFromInputs(pickupDate, val, returnDate, returnTime);
                      }}
                      className="w-full mt-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2 py-1 text-xs font-semibold tabular-nums"
                    >
                      {TIME_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="hero-return-date" className="block text-[10px] font-bold text-[#64748B] uppercase">
                      Return Date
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
                      className="w-full mt-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2 py-1 text-xs font-semibold tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="hero-return-time" className="block text-[10px] font-bold text-[#64748B] uppercase">
                      Return Time
                    </label>
                    <select
                      id="hero-return-time"
                      value={returnTime}
                      onChange={(e) => {
                        const val = e.target.value;
                        setReturnTime(val);
                        recomputeDurationFromInputs(pickupDate, pickupTime, returnDate, val);
                      }}
                      className="w-full mt-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2 py-1 text-xs font-semibold tabular-nums"
                    >
                      {TIME_SLOTS.map((slot) => (
                        <option key={`r-${slot}`} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-100">
                  {[
                    { label: "4 Hours", hours: 4 },
                    { label: "1 Day", hours: 24 },
                    { label: "3 Days", hours: 72 },
                    { label: "1 Week", hours: 168 },
                  ].map((chip) => (
                    <button
                      key={chip.hours}
                      type="button"
                      onClick={() => {
                        handleQuickDuration(chip.hours);
                        setPickupPresetLabel(chip.label);
                      }}
                      className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                        durationHours === chip.hours
                          ? "bg-[#1A6BFF] text-white"
                          : "bg-slate-100 text-[#0A213F] hover:bg-slate-200"
                      }`}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Primary CTA Button */}
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={Boolean(dateError)}
              className="w-full h-full min-h-[52px] px-4 py-3 bg-[#1A6BFF] hover:bg-[#1557D6] disabled:opacity-50 text-white font-heading font-bold text-sm rounded-xl shadow-md shadow-blue-600/20 flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{modeTab === "ride" ? "Find a Ride" : "Search Rentals"}</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </div>

        {dateError && (
          <div role="alert" className="mt-2.5 p-2 bg-red-50 border border-red-200 rounded-lg text-xs text-[#DC2626] flex items-center gap-2">
            <AlertCircle size={14} className="shrink-0" />
            <span>{dateError}</span>
          </div>
        )}
      </form>

      <LocationMapPickerModal
        isOpen={isMapModalOpen}
        onClose={() => setIsMapModalOpen(false)}
        currentLocation={location || "Panaji, Goa"}
        onSelectLocation={(selectedLoc, lat, lng) => {
          setLocation(selectedLoc);
          setCoords({ lat, lng });
        }}
      />
    </div>
  );
};
