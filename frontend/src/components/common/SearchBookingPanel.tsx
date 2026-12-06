import React, { useState, useEffect, useRef } from "react";
import {
  Car,
  KeyRound,
  MapPin,
  Calendar,
  Clock,
  ArrowRight,
  Crosshair,
  Map,
  ChevronDown,
  AlertCircle,
  Bike,
  Loader2,
} from "lucide-react";
import { LocationMapPickerModal, POPULAR_HOTSPOTS } from "./LocationMapPickerModal";
import { useApp } from "../../context/AppContext";
import {
  TIME_SLOTS,
  addHoursToIso,
  combineIstDateAndTimeToIso,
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
  const [dropLocation, setDropLocation] = useState<string>(searchState.searchQuery || "");
  const [coords, setCoords] = useState<{ lat?: number; lng?: number }>({
    lat: searchState.lat,
    lng: searchState.lng,
  });

  const [pickupDate, setPickupDate] = useState<string>(() => formatIstDateInput(searchState.pickupAt));
  const [pickupTime, setPickupTime] = useState<string>(() => formatIstSlotLabel(searchState.pickupAt));
  const [returnDate, setReturnDate] = useState<string>(() => formatIstDateInput(searchState.returnAt));
  const [returnTime, setReturnTime] = useState<string>(() => formatIstSlotLabel(searchState.returnAt));
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [isMapModalOpen, setIsMapModalOpen] = useState(false);
  const [isDetectingGps, setIsDetectingGps] = useState(false);

  const locationRef = useRef<HTMLDivElement>(null);
  const [todayIst] = useState<string>(() => formatIstDateInput(new Date().toISOString()));

  useEffect(() => {
    const onOutsideClick = (event: MouseEvent) => {
      if (locationRef.current && !locationRef.current.contains(event.target as Node)) {
        setIsLocationOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutsideClick);
    return () => document.removeEventListener("mousedown", onOutsideClick);
  }, []);

  const handlePickupChange = (nextDate: string, nextTime: string) => {
    setPickupDate(nextDate);
    setPickupTime(nextTime);
    setFormError(null);

    const pIso = combineIstDateAndTimeToIso(nextDate, nextTime);
    const rIso = combineIstDateAndTimeToIso(returnDate, returnTime);
    if (pIso && (!rIso || new Date(rIso) <= new Date(pIso))) {
      const bumpedReturnIso = addHoursToIso(pIso, 24);
      setReturnDate(formatIstDateInput(bumpedReturnIso));
      setReturnTime(formatIstSlotLabel(bumpedReturnIso));
    }
  };

  const handleGpsDetect = () => {
    setIsDetectingGps(true);
    setFormError(null);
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
    setFormError(null);

    if (!location.trim()) {
      setFormError("Please enter or choose a pickup location.");
      return;
    }

    if (modeTab === "ride" && !dropLocation.trim()) {
      setFormError("Please enter your drop location to search rides.");
      return;
    }

    const pickupAt = combineIstDateAndTimeToIso(pickupDate, pickupTime);
    if (!pickupAt) {
      setFormError("Please select a valid pickup date and time.");
      return;
    }

    const resolvedReturnAt =
      modeTab === "ride"
        ? addHoursToIso(pickupAt, 4)
        : combineIstDateAndTimeToIso(returnDate, returnTime);

    if (!resolvedReturnAt) {
      setFormError("Please select a valid return date and time.");
      return;
    }

    const check = validateScheduleRange(pickupAt, resolvedReturnAt);
    if (!check.valid) {
      setFormError(check.error || "Return date & time must be after pickup.");
      return;
    }

    setIsSubmitting(true);
    const nextState: SearchState = {
      vehicleType: modeTab === "rental" ? selectedType : "all",
      location: location.trim(),
      lat: coords.lat,
      lng: coords.lng,
      pickupAt,
      returnAt: resolvedReturnAt,
      durationHours: check.durationHours,
      searchQuery: modeTab === "ride" ? dropLocation.trim() : "",
    };
    setSearchState(nextState);
    onSearch(nextState);
    setIsSubmitting(false);
  };

  return (
    <div
      className={`animate-hero-fade animate-hero-delay-2 bg-[#F8FBFF] text-[#172B45] rounded-2xl border border-[#D4E1F0] shadow-2xl max-w-[780px] relative z-20 ${className}`}
    >
      {/* Two Primary Tabs */}
      <div role="tablist" aria-label="Booking mode" className="flex border-b border-[#D4E1F0] px-3 pt-2.5 gap-1.5">
        <button
          id="tab-book-ride"
          type="button"
          role="tab"
          aria-selected={modeTab === "ride"}
          aria-controls="panel-booking-form"
          onClick={() => {
            setModeTab("ride");
            setFormError(null);
          }}
          className={`px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors border-b-2 cursor-pointer ${
            modeTab === "ride"
              ? "border-[#2563EB] bg-[#DBEAFE] text-[#172B45]"
              : "border-transparent text-[#52677F] hover:text-[#172B45] hover:bg-[#EAF2FC]"
          }`}
        >
          <Car size={16} className={modeTab === "ride" ? "text-[#2563EB]" : "text-[#52677F]"} />
          <span>Book a Ride</span>
        </button>

        <button
          id="tab-rent-vehicle"
          type="button"
          role="tab"
          aria-selected={modeTab === "rental"}
          aria-controls="panel-booking-form"
          onClick={() => {
            setModeTab("rental");
            setFormError(null);
          }}
          className={`px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors border-b-2 cursor-pointer ${
            modeTab === "rental"
              ? "border-[#2563EB] bg-[#DBEAFE] text-[#172B45]"
              : "border-transparent text-[#52677F] hover:text-[#172B45] hover:bg-[#EAF2FC]"
          }`}
        >
          <KeyRound size={15} className={modeTab === "rental" ? "text-[#2563EB]" : "text-[#52677F]"} />
          <span>Rent a Vehicle</span>
        </button>
      </div>

      {/* Form Panel */}
      <form
        id="panel-booking-form"
        role="tabpanel"
        aria-labelledby={modeTab === "ride" ? "tab-book-ride" : "tab-rent-vehicle"}
        onSubmit={handleSubmit}
        noValidate
        className="p-3.5 sm:p-4 space-y-3"
      >
        <div
          className={
            modeTab === "ride"
              ? "flex flex-col md:grid md:grid-cols-2 lg:flex lg:flex-row gap-2.5 items-stretch"
              : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-2.5 items-stretch"
          }
        >
          {/* Pickup Location (Shared & Preserved Across Tabs) */}
          <div
            ref={locationRef}
            className={`${modeTab === "ride" ? "lg:flex-1 lg:min-w-0" : "lg:col-span-3"} relative`}
          >
            <div className="h-full min-h-[56px] px-3 py-2 rounded-xl bg-[#EAF2FC] hover:bg-[#FFFFFF] focus-within:bg-[#FFFFFF] border border-[#D4E1F0] focus-within:border-[#2563EB] flex items-center gap-2.5 transition-colors">
              <MapPin size={16} className="text-[#2563EB] shrink-0" />
              <div className="min-w-0 flex-1">
                <label
                  htmlFor="hero-pickup-location"
                  className="block text-[10px] font-semibold uppercase tracking-wider text-[#52677F] whitespace-nowrap"
                >
                  Pickup Location
                </label>
                <input
                  id="hero-pickup-location"
                  type="text"
                  value={location}
                  onFocus={() => setIsLocationOpen(true)}
                  onChange={(e) => {
                    setLocation(e.target.value);
                    setIsLocationOpen(true);
                    setFormError(null);
                  }}
                  placeholder="Enter city or hub"
                  className="w-full bg-transparent text-xs sm:text-sm font-semibold text-[#172B45] placeholder:text-[#52677F] focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => setIsLocationOpen((o) => !o)}
                aria-label="Choose pickup hub"
                className="text-[#52677F] hover:text-[#2563EB] cursor-pointer p-1"
              >
                <ChevronDown size={15} />
              </button>
            </div>

            {isLocationOpen && (
              <div className="absolute left-0 right-0 top-15 bg-[#FFFFFF] border border-[#D4E1F0] rounded-xl shadow-2xl p-2 z-50 space-y-1 text-[#172B45]">
                <div className="flex items-center gap-1.5 px-1.5 py-1 border-b border-[#D4E1F0]">
                  <button
                    type="button"
                    onClick={handleGpsDetect}
                    className="flex-1 text-left text-[11px] font-semibold text-[#2563EB] hover:bg-[#EAF2FC] px-2 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer"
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
                    className="text-[11px] font-semibold text-[#172B45] hover:bg-[#EAF2FC] px-2.5 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer"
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
                      setFormError(null);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[#EAF2FC] flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#172B45] truncate">{spot.name}</p>
                      <p className="text-[11px] text-[#52677F] truncate">{spot.address}</p>
                    </div>
                    <span className="text-[10px] font-semibold text-[#2563EB] bg-[#DBEAFE] px-2 py-0.5 rounded-full shrink-0">
                      {spot.tag}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {modeTab === "ride" ? (
            <>
              {/* Ride Tab: Drop Location */}
              <div className="lg:flex-1 lg:min-w-0">
                <div className="h-full min-h-[56px] px-3 py-2 rounded-xl bg-[#EAF2FC] hover:bg-[#FFFFFF] focus-within:bg-[#FFFFFF] border border-[#D4E1F0] focus-within:border-[#2563EB] flex items-center gap-2.5 transition-colors">
                  <MapPin size={16} className="text-[#52677F] shrink-0" />
                  <div className="min-w-0 flex-1">
                    <label
                      htmlFor="hero-drop-location"
                      className="block text-[10px] font-semibold uppercase tracking-wider text-[#52677F] whitespace-nowrap"
                    >
                      Drop Location
                    </label>
                    <input
                      id="hero-drop-location"
                      type="text"
                      value={dropLocation}
                      onChange={(e) => {
                        setDropLocation(e.target.value);
                        setFormError(null);
                      }}
                      placeholder="Where to?"
                      className="w-full bg-transparent text-xs sm:text-sm font-semibold text-[#172B45] placeholder:text-[#52677F] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Ride Tab: Date & Time */}
              <div className="lg:w-[228px] lg:shrink-0">
                <div className="h-full min-h-[56px] px-3 py-2 rounded-xl bg-[#EAF2FC] hover:bg-[#FFFFFF] focus-within:bg-[#FFFFFF] border border-[#D4E1F0] focus-within:border-[#2563EB] flex items-center gap-2 transition-colors">
                  <Calendar size={15} className="text-[#52677F] shrink-0" />
                  <div className="min-w-0 flex-1">
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#52677F] whitespace-nowrap">
                      Date &amp; Time
                    </span>
                    <div className="flex items-center gap-1 mt-0.5">
                      <input
                        id="hero-ride-date"
                        aria-label="Pickup date"
                        type="date"
                        value={pickupDate}
                        min={todayIst}
                        onChange={(e) => handlePickupChange(e.target.value, pickupTime)}
                        className="w-[108px] bg-transparent text-[11px] font-semibold text-[#172B45] focus:outline-none tabular-nums shrink-0"
                      />
                      <select
                        id="hero-ride-time"
                        aria-label="Pickup time"
                        value={pickupTime}
                        onChange={(e) => handlePickupChange(pickupDate, e.target.value)}
                        className="bg-[#FFFFFF] border border-[#D4E1F0] text-[11px] font-semibold text-[#172B45] rounded px-1 py-0.5 focus:outline-none tabular-nums cursor-pointer"
                      >
                        {TIME_SLOTS.map((slot) => (
                          <option key={`ride-${slot}`} value={slot}>
                            {slot}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Rental Tab: Pickup Date & Time */}
              <div className="lg:col-span-3">
                <div className="h-full min-h-[56px] px-3 py-2 rounded-xl bg-[#EAF2FC] hover:bg-[#FFFFFF] focus-within:bg-[#FFFFFF] border border-[#D4E1F0] focus-within:border-[#2563EB] flex items-center gap-2 transition-colors">
                  <Calendar size={15} className="text-[#52677F] shrink-0" />
                  <div className="min-w-0 flex-1">
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#52677F] whitespace-nowrap">
                      Pickup Date &amp; Time
                    </span>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <input
                        id="hero-rental-pickup-date"
                        aria-label="Rental pickup date"
                        type="date"
                        value={pickupDate}
                        min={todayIst}
                        onChange={(e) => handlePickupChange(e.target.value, pickupTime)}
                        className="bg-transparent text-xs font-semibold text-[#172B45] focus:outline-none tabular-nums min-w-0"
                      />
                      <select
                        id="hero-rental-pickup-time"
                        aria-label="Rental pickup time"
                        value={pickupTime}
                        onChange={(e) => handlePickupChange(pickupDate, e.target.value)}
                        className="bg-[#FFFFFF] border border-[#D4E1F0] text-xs font-semibold text-[#172B45] rounded px-1 py-0.5 focus:outline-none tabular-nums cursor-pointer"
                      >
                        {TIME_SLOTS.map((slot) => (
                          <option key={`rent-p-${slot}`} value={slot}>
                            {slot}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Rental Tab: Return Date & Time */}
              <div className="lg:col-span-3">
                <div className="h-full min-h-[56px] px-3 py-2 rounded-xl bg-[#EAF2FC] hover:bg-[#FFFFFF] focus-within:bg-[#FFFFFF] border border-[#D4E1F0] focus-within:border-[#2563EB] flex items-center gap-2 transition-colors">
                  <Clock size={15} className="text-[#52677F] shrink-0" />
                  <div className="min-w-0 flex-1">
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#52677F] whitespace-nowrap">
                      Return Date &amp; Time
                    </span>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <input
                        id="hero-rental-return-date"
                        aria-label="Rental return date"
                        type="date"
                        value={returnDate}
                        min={pickupDate || todayIst}
                        onChange={(e) => {
                          setReturnDate(e.target.value);
                          setFormError(null);
                        }}
                        className="bg-transparent text-xs font-semibold text-[#172B45] focus:outline-none tabular-nums min-w-0"
                      />
                      <select
                        id="hero-rental-return-time"
                        aria-label="Rental return time"
                        value={returnTime}
                        onChange={(e) => {
                          setReturnTime(e.target.value);
                          setFormError(null);
                        }}
                        className="bg-[#FFFFFF] border border-[#D4E1F0] text-xs font-semibold text-[#172B45] rounded px-1 py-0.5 focus:outline-none tabular-nums cursor-pointer"
                      >
                        {TIME_SLOTS.map((slot) => (
                          <option key={`rent-r-${slot}`} value={slot}>
                            {slot}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Rental Tab: Vehicle Category */}
              <div className="md:col-span-2 lg:col-span-3">
                <div className="h-full min-h-[56px] px-3 py-2 rounded-xl bg-[#EAF2FC] hover:bg-[#FFFFFF] focus-within:bg-[#FFFFFF] border border-[#D4E1F0] focus-within:border-[#2563EB] flex items-center gap-2 transition-colors">
                  <Bike size={15} className="text-[#52677F] shrink-0" />
                  <div className="min-w-0 flex-1">
                    <label
                      htmlFor="hero-vehicle-category"
                      className="block text-[10px] font-semibold uppercase tracking-wider text-[#52677F] whitespace-nowrap"
                    >
                      Vehicle Category
                    </label>
                    <select
                      id="hero-vehicle-category"
                      value={selectedType}
                      onChange={(e) => setSelectedType(e.target.value)}
                      className="w-full bg-[#FFFFFF] border border-[#D4E1F0] text-xs sm:text-sm font-semibold text-[#172B45] rounded px-1.5 py-0.5 focus:outline-none cursor-pointer mt-0.5"
                    >
                      <option value="all">All Vehicles</option>
                      <option value="scooty">Scooties</option>
                      <option value="bike">Motorcycles</option>
                      <option value="car">Cars &amp; SUVs</option>
                    </select>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Primary Search CTA */}
          <div className={`${modeTab === "ride" ? "md:col-span-2 lg:shrink-0" : "md:col-span-2 lg:col-span-12"}`}>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full lg:w-auto h-full min-h-[54px] px-5 py-3 bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.99] disabled:opacity-60 text-white font-heading font-bold text-sm rounded-xl shadow-lg shadow-blue-950/30 flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
            >
              {isSubmitting ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <>
                  <span>{modeTab === "ride" ? "Search Rides" : "Find Vehicles"}</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </div>
        </div>

        {formError && (
          <div
            role="alert"
            className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-[#DC2626] text-xs font-medium flex items-center gap-2"
          >
            <AlertCircle size={14} className="shrink-0 text-[#DC2626]" />
            <span>{formError}</span>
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
          setFormError(null);
        }}
      />
    </div>
  );
};
