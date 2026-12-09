import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { PageBanner } from "../../components/common/PageBanner";
import { Reveal } from "../../components/common/Reveal";
import { VehicleCard } from "../../components/common/VehicleCard";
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
  const { searchState, setSearchState, vehicles } = useApp();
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

  const featuredVehicles = vehicles.slice(0, 4);

  return (
    <div className="pb-16 space-y-14">
      <PageBanner
        eyebrow="Self-Drive & Chauffeur Fleet"
        title="Rent a Vehicle"
        accentWord="Vehicle"
        subtitle="Flexible, affordable self-drive and chauffeur rentals for your trips, work or weekends across verified regional hubs."
      >
        <div className="bg-[#F8FBFF] text-[#172B45] rounded-3xl p-5 sm:p-7 border border-[#D4E1F0] shadow-[0_18px_46px_rgba(15,23,42,0.08)]">
          {/* Drive Mode Tabs */}
          <div className="flex flex-wrap items-center gap-2.5 mb-5">
            <button
              type="button"
              onClick={() => setDriveMode("self")}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer border ${
                driveMode === "self"
                  ? "bg-[#DBEAFE] text-[#1D4ED8] border-[#2563EB]/30 shadow-xs"
                  : "bg-[#FFFFFF] text-[#52677F] border-[#D4E1F0] hover:text-[#172B45] hover:bg-[#EAF2FC]"
              }`}
            >
              <Car size={16} />
              <span>Self Drive</span>
            </button>

            <button
              type="button"
              onClick={() => setDriveMode("driver")}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer border ${
                driveMode === "driver"
                  ? "bg-[#DBEAFE] text-[#1D4ED8] border-[#2563EB]/30 shadow-xs"
                  : "bg-[#FFFFFF] text-[#52677F] border-[#D4E1F0] hover:text-[#172B45] hover:bg-[#EAF2FC]"
              }`}
            >
              <UserCheck size={16} />
              <span>With Driver</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
              {/* Pickup Location */}
              <div className="p-3.5 rounded-2xl bg-[#FFFFFF] border border-[#D4E1F0] focus-within:border-[#2563EB] flex items-center gap-3 transition-colors">
                <div className="w-9 h-9 rounded-xl bg-[#EAF2FC] text-[#2563EB] flex items-center justify-center shrink-0">
                  <MapPin size={17} />
                </div>
                <div className="min-w-0 flex-1">
                  <label
                    htmlFor="rentals-location"
                    className="block text-[10px] font-bold uppercase tracking-wider text-[#52677F]"
                  >
                    Pickup Location
                  </label>
                  <select
                    id="rentals-location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full bg-transparent text-sm font-bold text-[#172B45] focus:outline-none cursor-pointer mt-0.5"
                  >
                    <option value="Goa">Panaji / Calangute, Goa</option>
                    <option value="Dehradun">Dehradun, Uttarakhand</option>
                    <option value="Bengaluru">Indiranagar, Bengaluru</option>
                  </select>
                </div>
              </div>

              {/* Pickup Date & Time */}
              <div className="p-3.5 rounded-2xl bg-[#FFFFFF] border border-[#D4E1F0] focus-within:border-[#2563EB] grid grid-cols-2 gap-3 transition-colors">
                <div className="min-w-0">
                  <label
                    htmlFor="rentals-pickup-date"
                    className="text-[10px] font-bold uppercase tracking-wider text-[#52677F] flex items-center gap-1"
                  >
                    <Calendar size={11} className="text-[#2563EB]" /> Pickup Date
                  </label>
                  <input
                    id="rentals-pickup-date"
                    type="date"
                    value={pickupDate}
                    min={todayIst}
                    onChange={(e) => setPickupDate(e.target.value)}
                    className="w-full bg-transparent text-xs sm:text-sm font-bold text-[#172B45] focus:outline-none mt-1 tabular-nums"
                  />
                </div>
                <div className="min-w-0 border-l border-[#D4E1F0] pl-3">
                  <label
                    htmlFor="rentals-pickup-time"
                    className="text-[10px] font-bold uppercase tracking-wider text-[#52677F] flex items-center gap-1"
                  >
                    <Clock size={11} className="text-[#2563EB]" /> Pickup Time
                  </label>
                  <select
                    id="rentals-pickup-time"
                    value={pickupTime}
                    onChange={(e) => setPickupTime(e.target.value)}
                    className="w-full bg-transparent text-xs sm:text-sm font-bold text-[#172B45] focus:outline-none mt-1 tabular-nums"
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
              <div className="p-3.5 rounded-2xl bg-[#FFFFFF] border border-[#D4E1F0] focus-within:border-[#2563EB] grid grid-cols-2 gap-3 transition-colors">
                <div className="min-w-0">
                  <label
                    htmlFor="rentals-return-date"
                    className="text-[10px] font-bold uppercase tracking-wider text-[#52677F] flex items-center gap-1"
                  >
                    <Calendar size={11} className="text-[#2563EB]" /> Return Date
                  </label>
                  <input
                    id="rentals-return-date"
                    type="date"
                    value={returnDate}
                    min={pickupDate || todayIst}
                    onChange={(e) => setReturnDate(e.target.value)}
                    className="w-full bg-transparent text-xs sm:text-sm font-bold text-[#172B45] focus:outline-none mt-1 tabular-nums"
                  />
                </div>
                <div className="min-w-0 border-l border-[#D4E1F0] pl-3">
                  <label
                    htmlFor="rentals-return-time"
                    className="text-[10px] font-bold uppercase tracking-wider text-[#52677F] flex items-center gap-1"
                  >
                    <Clock size={11} className="text-[#2563EB]" /> Return Time
                  </label>
                  <select
                    id="rentals-return-time"
                    value={returnTime}
                    onChange={(e) => setReturnTime(e.target.value)}
                    className="w-full bg-transparent text-xs sm:text-sm font-bold text-[#172B45] focus:outline-none mt-1 tabular-nums"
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
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-3 border-t border-[#D4E1F0]">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-xs font-bold text-[#172B45] mr-1">Rental Duration</span>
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
                      className={`px-3.5 py-2 rounded-xl border text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                        selected
                          ? "bg-[#DBEAFE] border-[#2563EB] shadow-2xs"
                          : "bg-white border-[#D4E1F0] hover:bg-[#EAF2FC]"
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                          selected ? "border-[#2563EB]" : "border-[#94A3B8]"
                        }`}
                      >
                        {selected && <span className="w-2 h-2 rounded-full bg-[#2563EB]" />}
                      </span>
                      <span className="leading-tight">
                        <span className="block text-xs font-bold text-[#172B45]">{opt.title}</span>
                        <span className="block text-[10px] text-[#52677F]">{opt.sub}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="submit"
                className="px-7 py-3 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-heading font-bold text-sm rounded-[12px] shadow-[0_8px_20px_rgba(37,99,235,0.24)] transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Search Rentals</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </form>
        </div>
      </PageBanner>

      {/* 4 Compact Value Pillars matching Homepage Trust Strip */}
      <Reveal delayMs={40}>
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-[#F8FBFF] rounded-2xl border border-[#D4E1F0] px-6 py-5 grid grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                icon: ShieldCheck,
                title: "Verified Vehicles",
                desc: "Inspected, insured & maintained",
              },
              {
                icon: Repeat,
                title: "Flexible Plans",
                desc: "Hourly, Daily & Weekly rentals",
              },
              {
                icon: IndianRupee,
                title: "Transparent Pricing",
                desc: "Zero hidden hub fees",
              },
              {
                icon: Headphones,
                title: "24×7 Support",
                desc: "Roadside & trip assistance",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#DBEAFE] text-[#2563EB] flex items-center justify-center shrink-0">
                    <Icon size={19} />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-heading font-bold text-sm text-[#172B45] truncate">
                      {item.title}
                    </h2>
                    <p className="text-xs text-[#52677F] truncate">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </Reveal>

      {/* Browse by Vehicle Class — matching Homepage Travel Discovery cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-flex px-2.5 py-0.5 rounded-full bg-[#DBEAFE] text-[#2563EB] text-[10px] font-bold uppercase tracking-wider mb-1.5">
                Self-Drive Classes
              </span>
              <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[#172B45]">
                Choose your ride category.
              </h2>
            </div>
            <Link
              to="/explore"
              className="group text-xs sm:text-sm font-bold text-[#2563EB] hover:text-[#1D4ED8] inline-flex items-center gap-1.5"
            >
              <span>Browse full marketplace</span>
              <ArrowRight size={15} className="transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              title: "Scooties & EVs",
              subtitle: "Effortless city commutes and beach lanes.",
              image: "/vehicles/ather-450x.jpg",
              to: "/explore?type=scooty",
            },
            {
              title: "Bikes & Cruisers",
              subtitle: "Built for mountain passes and weekend highways.",
              image: "/vehicles/royal-enfield.jpg",
              to: "/explore?type=bike",
            },
            {
              title: "Cars & SUVs",
              subtitle: "Spacious self-drive cabins for long getaways.",
              image: "/vehicles/mahindra-thar.jpg",
              to: "/explore?type=car",
            },
          ].map((cat, idx) => (
            <Reveal key={cat.title} delayMs={idx * 80}>
              <Link
                to={cat.to}
                className="group relative rounded-2xl overflow-hidden aspect-[16/10] shadow-md hover:shadow-xl hover:-translate-y-1 transition-all duration-300 block border border-[#D4E1F0]"
              >
                <img
                  src={cat.image}
                  alt={cat.title}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/85 via-[#0F172A]/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 flex items-end justify-between gap-3 text-white">
                  <div>
                    <h3 className="font-heading font-bold text-lg sm:text-xl leading-snug">
                      {cat.title}
                    </h3>
                    <p className="text-xs text-slate-200 mt-0.5">{cat.subtitle}</p>
                  </div>
                  <span className="w-9 h-9 rounded-full bg-white/15 group-hover:bg-[#2563EB] border border-white/35 text-white flex items-center justify-center shrink-0 transition-all duration-200 group-hover:translate-x-0.5">
                    <ArrowRight size={15} />
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Live Fleet Spotlight */}
      {featuredVehicles.length > 0 && (
        <Reveal delayMs={60}>
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="eyebrow-label block mb-1">READY FOR PICKUP</span>
                <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[#172B45]">
                  Featured Verified Fleet
                </h2>
              </div>
              <Link
                to="/explore"
                className="text-xs sm:text-sm font-bold text-[#2563EB] hover:text-[#1D4ED8] inline-flex items-center gap-1.5"
              >
                <span>See all vehicles</span>
                <ArrowRight size={15} />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {featuredVehicles.map((vehicle) => (
                <VehicleCard
                  key={vehicle.id}
                  vehicle={vehicle}
                  onSelect={(id) => navigate(`/vehicle/${id}`)}
                  onQuickBook={(id) => navigate(`/book/${id}`)}
                />
              ))}
            </div>
          </section>
        </Reveal>
      )}
    </div>
  );
};
