import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { PageBanner } from "../../components/common/PageBanner";
import {
  TIME_SLOTS,
  addHoursToIso,
  combineIstDateAndTimeToIso,
  formatIstDateInput,
  formatIstSlotLabel,
  validateScheduleRange,
} from "../../utils/dateUtils";
import {
  Car,
  UserCheck,
  MapPin,
  Calendar,
  Clock,
  ArrowRight,
  ShieldCheck,
  Repeat,
  IndianRupee,
  Headphones,
  AlertCircle,
} from "lucide-react";

type RentalPlanChoice = "hourly" | "daily" | "weekly";

export const RentalsLandingPage: React.FC = () => {
  const { searchState, setSearchState } = useApp();
  const navigate = useNavigate();

  const [driveMode, setDriveMode] = useState<"self" | "driver">("self");
  const [location, setLocation] = useState(searchState.location || "Dehradun");
  const [pickupDate, setPickupDate] = useState(() => formatIstDateInput(searchState.pickupAt));
  const [pickupTime, setPickupTime] = useState(() => formatIstSlotLabel(searchState.pickupAt));
  const [returnDate, setReturnDate] = useState(() => formatIstDateInput(searchState.returnAt));
  const [returnTime, setReturnTime] = useState(() => formatIstSlotLabel(searchState.returnAt));
  const [durationPreset, setDurationPreset] = useState<RentalPlanChoice>("daily");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [todayIst] = useState(() => formatIstDateInput(new Date().toISOString()));

  const applyPreset = (preset: RentalPlanChoice) => {
    setDurationPreset(preset);
    const hours = preset === "hourly" ? 4 : preset === "daily" ? 24 : 168;
    const pIso = combineIstDateAndTimeToIso(pickupDate, pickupTime);
    if (!pIso) return;
    const rIso = addHoursToIso(pIso, hours);
    setReturnDate(formatIstDateInput(rIso));
    setReturnTime(formatIstSlotLabel(rIso));
    setErrorMsg(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const pIso = combineIstDateAndTimeToIso(pickupDate, pickupTime);
    const rIso = combineIstDateAndTimeToIso(returnDate, returnTime);
    if (!pIso || !rIso) {
      setErrorMsg("Please select valid pickup and return dates & times.");
      return;
    }
    const validation = validateScheduleRange(pIso, rIso);
    if (!validation.valid) {
      setErrorMsg(validation.error || "Invalid schedule.");
      return;
    }

    setSearchState({
      ...searchState,
      location: location.trim(),
      pickupAt: pIso,
      returnAt: rIso,
      durationHours: validation.durationHours,
    });

    const params = new URLSearchParams();
    if (location.trim()) params.set("location", location.trim());
    params.set("pickupAt", pIso);
    params.set("returnAt", rIso);
    if (driveMode === "driver") params.set("type", "car");
    navigate(`/explore?${params.toString()}`);
  };

  return (
    <div className="pb-16">
      <PageBanner
        title="Rent a Vehicle"
        subtitle="Flexible, affordable self-drive and chauffeur rentals for your trips, work or weekends."
      >
        <div className="bg-white text-[#0A213F] rounded-2xl p-5 sm:p-7 border border-[#E2E8F0] shadow-xl">
          {/* Drive Mode Tabs */}
          <div className="flex flex-wrap items-center gap-2.5 mb-5">
            <button
              type="button"
              onClick={() => setDriveMode("self")}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer ${
                driveMode === "self"
                  ? "bg-[#1A6BFF] text-white shadow-xs"
                  : "bg-[#F2F6FC] text-[#0A213F] border border-[#E2E8F0] hover:bg-slate-100"
              }`}
            >
              <Car size={16} />
              <span>Self Drive</span>
            </button>

            <button
              type="button"
              onClick={() => setDriveMode("driver")}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer ${
                driveMode === "driver"
                  ? "bg-[#1A6BFF] text-white shadow-xs"
                  : "bg-[#F2F6FC] text-[#0A213F] border border-[#E2E8F0] hover:bg-slate-100"
              }`}
            >
              <UserCheck size={16} />
              <span>With Driver</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
              {/* Pickup Location */}
              <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center gap-3">
                <MapPin size={18} className="text-[#1A6BFF] shrink-0" />
                <div className="min-w-0 flex-1">
                  <label
                    htmlFor="rentals-location"
                    className="block text-[11px] font-bold text-[#64748B]"
                  >
                    Pickup Location
                  </label>
                  <select
                    id="rentals-location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full bg-transparent text-sm font-bold text-[#0A213F] focus:outline-none cursor-pointer"
                  >
                    <option value="Goa">Panaji / Calangute, Goa</option>
                    <option value="Dehradun">Dehradun, Uttarakhand</option>
                    <option value="Bengaluru">Indiranagar, Bengaluru</option>
                  </select>
                </div>
              </div>

              {/* Pickup Date & Time */}
              <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] grid grid-cols-2 gap-3">
                <div className="min-w-0">
                  <label
                    htmlFor="rentals-pickup-date"
                    className="text-[11px] font-bold text-[#64748B] flex items-center gap-1"
                  >
                    <Calendar size={12} className="text-[#1A6BFF]" /> Pickup Date
                  </label>
                  <input
                    id="rentals-pickup-date"
                    type="date"
                    value={pickupDate}
                    min={todayIst}
                    onChange={(e) => setPickupDate(e.target.value)}
                    className="w-full bg-transparent text-xs sm:text-sm font-bold text-[#0A213F] focus:outline-none mt-0.5 tabular-nums"
                  />
                </div>
                <div className="min-w-0 border-l border-[#E2E8F0] pl-3">
                  <label
                    htmlFor="rentals-pickup-time"
                    className="text-[11px] font-bold text-[#64748B] flex items-center gap-1"
                  >
                    <Clock size={12} className="text-[#1A6BFF]" /> Pickup Time
                  </label>
                  <select
                    id="rentals-pickup-time"
                    value={pickupTime}
                    onChange={(e) => setPickupTime(e.target.value)}
                    className="w-full bg-transparent text-xs sm:text-sm font-bold text-[#0A213F] focus:outline-none mt-0.5 tabular-nums"
                  >
                    {TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Return Date & Time */}
              <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] grid grid-cols-2 gap-3">
                <div className="min-w-0">
                  <label
                    htmlFor="rentals-return-date"
                    className="text-[11px] font-bold text-[#64748B] flex items-center gap-1"
                  >
                    <Calendar size={12} className="text-[#1A6BFF]" /> Return Date
                  </label>
                  <input
                    id="rentals-return-date"
                    type="date"
                    value={returnDate}
                    min={pickupDate || todayIst}
                    onChange={(e) => setReturnDate(e.target.value)}
                    className="w-full bg-transparent text-xs sm:text-sm font-bold text-[#0A213F] focus:outline-none mt-0.5 tabular-nums"
                  />
                </div>
                <div className="min-w-0 border-l border-[#E2E8F0] pl-3">
                  <label
                    htmlFor="rentals-return-time"
                    className="text-[11px] font-bold text-[#64748B] flex items-center gap-1"
                  >
                    <Clock size={12} className="text-[#1A6BFF]" /> Return Time
                  </label>
                  <select
                    id="rentals-return-time"
                    value={returnTime}
                    onChange={(e) => setReturnTime(e.target.value)}
                    className="w-full bg-transparent text-xs sm:text-sm font-bold text-[#0A213F] focus:outline-none mt-0.5 tabular-nums"
                  >
                    {TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-[#DC2626] flex items-center gap-2"
              >
                <AlertCircle size={15} className="shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Rental Duration Radio Row + CTA */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-2 border-t border-[#E2E8F0]">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs font-bold text-[#0A213F]">Rental Duration</span>
                {[
                  { id: "daily" as const, title: "Daily", sub: "(24 Hours)" },
                  { id: "hourly" as const, title: "Hourly", sub: "(Min. 4 Hours)" },
                  { id: "weekly" as const, title: "Weekly", sub: "(7 Days)" },
                ].map((opt) => {
                  const selected = durationPreset === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => applyPreset(opt.id)}
                      className={`px-3.5 py-2 rounded-xl border text-left flex items-center gap-2.5 transition-colors cursor-pointer ${
                        selected
                          ? "bg-[#EFF6FF] border-[#1A6BFF]"
                          : "bg-white border-[#E2E8F0] hover:bg-[#F8FAFC]"
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                          selected ? "border-[#1A6BFF]" : "border-slate-300"
                        }`}
                      >
                        {selected && <span className="w-2 h-2 rounded-full bg-[#1A6BFF]" />}
                      </span>
                      <span className="leading-tight">
                        <span className="block text-xs font-bold text-[#0A213F]">{opt.title}</span>
                        <span className="block text-[10px] text-[#64748B]">{opt.sub}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="submit"
                className="px-7 py-3 bg-[#1A6BFF] hover:bg-[#1557D6] text-white font-heading font-bold text-sm rounded-xl shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Search Rentals</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </form>
        </div>
      </PageBanner>

      {/* 4 Value Pillars below search */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-center">
          {[
            {
              icon: ShieldCheck,
              title: "Verified Vehicles",
              desc: "Inspected, insured & well-maintained partner fleets",
            },
            {
              icon: Repeat,
              title: "Flexible Plans",
              desc: "Hourly, Daily & Weekly self-drive options",
            },
            {
              icon: IndianRupee,
              title: "Transparent Pricing",
              desc: "Capped daily rates & clear escrow deposits",
            },
            {
              icon: Headphones,
              title: "24×7 Support",
              desc: "Live trip meter & roadside emergency desk",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs flex flex-col items-center space-y-2.5"
              >
                <div className="w-12 h-12 rounded-full bg-[#EFF6FF] text-[#1A6BFF] flex items-center justify-center">
                  <Icon size={22} />
                </div>
                <h2 className="font-heading font-bold text-sm text-[#0A213F]">{item.title}</h2>
                <p className="text-xs text-[#64748B] leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
