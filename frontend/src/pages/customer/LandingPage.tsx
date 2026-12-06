import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { SearchState } from "../../types";
import { SearchBookingPanel } from "../../components/common/SearchBookingPanel";
import { VehicleCard } from "../../components/common/VehicleCard";
import { ErrorState, LoadingSkeletonGrid } from "../../components/ui/StateBlocks";
import {
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Zap,
  Headphones,
  Compass,
  Smartphone,
  Car,
  KeyRound,
  Star,
  CheckCircle2,
  MapPin,
} from "lucide-react";

const TESTIMONIALS = [
  {
    name: "Aman Rawat",
    city: "Dehradun",
    quote:
      "Smooth pickup in Rajpur Road, clean bike and instant digital agreement. RideHub makes weekend mountain rides stress-free.",
  },
  {
    name: "Riya Sharma",
    city: "Goa · Panaji",
    quote:
      "Rented a Hunter 350 for my coastal trip. Zero surprise charges and immediate deposit clarity via pickup photos.",
  },
  {
    name: "Karan Negi",
    city: "Bengaluru",
    quote:
      "Reliable, fast OTP onboarding and transparent hourly caps. Perfect when commuting from Indiranagar Metro.",
  },
  {
    name: "Neha Gupta",
    city: "Candolim",
    quote:
      "Doorstep Activa 6G delivery right to our beach stay, plus instant hotel voucher unlock after return.",
  },
];

export const LandingPage: React.FC = () => {
  const { vehicles, catalogLoading, catalogError, refreshCatalog, searchState, dataSource } = useApp();
  const navigate = useNavigate();
  const [storyOffset, setStoryOffset] = useState(0);

  const featuredVehicles = vehicles
    .filter((v) => searchState.vehicleType === "all" || v.type === searchState.vehicleType)
    .slice(0, 4);

  const visibleTestimonials = [
    TESTIMONIALS[storyOffset % TESTIMONIALS.length],
    TESTIMONIALS[(storyOffset + 1) % TESTIMONIALS.length],
    TESTIMONIALS[(storyOffset + 2) % TESTIMONIALS.length],
  ];

  const handleSearchSubmit = (filters: SearchState) => {
    const params = new URLSearchParams();
    if (filters.vehicleType && filters.vehicleType !== "all") params.set("type", filters.vehicleType);
    if (filters.location) params.set("location", filters.location);
    if (filters.searchQuery) params.set("q", filters.searchQuery);
    if (filters.pickupAt) params.set("pickupAt", filters.pickupAt);
    if (filters.returnAt) params.set("returnAt", filters.returnAt);
    if (typeof filters.lat === "number") params.set("lat", String(filters.lat));
    if (typeof filters.lng === "number") params.set("lng", String(filters.lng));
    navigate(`/explore?${params.toString()}`);
  };

  return (
    <div className="space-y-16 pb-16">
      {/* 1. Screen 1 Scenic Twilight Hero Banner */}
      <section className="relative overflow-hidden bg-[#0A213F] text-white pt-10 sm:pt-14 pb-20 px-4 sm:px-6 lg:px-8">
        <img
          src="/images/hero-mountains.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-80 pointer-events-none select-none"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(180deg, rgba(7,24,48,0.82) 0%, rgba(10,33,63,0.48) 58%, rgba(242,246,252,1) 100%)",
          }}
        />

        <div className="max-w-7xl mx-auto relative z-10 space-y-8">
          <div className="max-w-2xl space-y-3">
            <span className="eyebrow-label-dark block">TRAVEL BEYOND ROUTINES</span>
            <h1 className="font-heading font-extrabold text-4xl sm:text-5xl lg:text-6xl tracking-tight leading-[1.06] text-white drop-shadow-xs">
              Go where life
              <br />
              takes <span className="text-[#22C55E]">you.</span>
            </h1>
            <p className="text-slate-100/95 text-sm sm:text-base max-w-xl leading-relaxed">
              Rides for today. Vehicles for tomorrow. Discover a verified way to move, travel, and self-drive across India&apos;s top hubs.
            </p>
          </div>

          <SearchBookingPanel onSearch={handleSearchSubmit} />

          {/* 4 Icon Value Strip directly under hero search card matching 1.png */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-2 text-[#0A213F]">
            {[
              {
                icon: Zap,
                title: "Flexible Options",
                sub: "Self-drive or hourly, your call.",
              },
              {
                icon: ShieldCheck,
                title: "Trusted & Verified",
                sub: "Audited garages & escrow safety.",
              },
              {
                icon: Headphones,
                title: "Travel Support",
                sub: "Live countdown & extensions.",
              },
              {
                icon: Compass,
                title: "Explore More",
                sub: "Cars, bikes and scooties.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="bg-white/90 backdrop-blur-sm border border-[#E2E8F0] rounded-2xl p-3.5 sm:p-4 flex items-center gap-3 shadow-xs"
                >
                  <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#1A6BFF] flex items-center justify-center shrink-0">
                    <Icon size={18} />
                  </div>
                  <div className="min-w-0">
                    <p className="font-heading font-bold text-xs sm:text-sm text-[#0A213F] truncate">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-[#64748B] truncate">{item.sub}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2. Journeys for every plan (3 Scenic Photo Cards matching 1.png) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="eyebrow-label block mb-1">EXPLORE YOUR WAY</span>
            <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[#0A213F]">
              Journeys for every plan.
            </h2>
          </div>
          <Link
            to="/explore"
            className="text-xs sm:text-sm font-bold text-[#1A6BFF] hover:text-[#1557D6] inline-flex items-center gap-1.5"
          >
            <span>Explore all options</span>
            <ArrowRight size={15} />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              title: "City Travel",
              subtitle: "For effortless metro & coast hops.",
              image: "/images/journey-city.jpg",
              to: "/explore?type=scooty",
            },
            {
              title: "Weekend Getaways",
              subtitle: "Short rides, unforgettable mountain roads.",
              image: "/images/journey-weekend.jpg",
              to: "/explore?type=bike",
            },
            {
              title: "Long Drives",
              subtitle: "For open highways and 4x4 trails.",
              image: "/images/journey-longdrive.jpg",
              to: "/explore?type=car",
            },
          ].map((card) => (
            <Link
              key={card.title}
              to={card.to}
              className="group relative rounded-2xl overflow-hidden aspect-[16/10] shadow-md block border border-white/60"
            >
              <img
                src={card.image}
                alt={card.title}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#071830]/90 via-[#071830]/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 flex items-end justify-between gap-3 text-white">
                <div>
                  <h3 className="font-heading font-bold text-lg sm:text-xl leading-snug">
                    {card.title}
                  </h3>
                  <p className="text-xs text-slate-200 mt-0.5">{card.subtitle}</p>
                </div>
                <span className="w-9 h-9 rounded-full bg-white/15 group-hover:bg-[#1A6BFF] border border-white/30 text-white flex items-center justify-center shrink-0 transition-colors">
                  <ArrowRight size={15} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Verified Live Fleet Showcase (Real DB Inventory) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E8F0] pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="eyebrow-label block">INSPECTED PARTNER FLEET</span>
              {dataSource === "preview-showcase" && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-[#1A6BFF] border border-blue-200">
                  Preview Showcase
                </span>
              )}
            </div>
            <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[#0A213F]">
              Ready for immediate pickup
            </h2>
          </div>
          <Link
            to="/rentals"
            className="text-xs sm:text-sm font-bold text-[#1A6BFF] hover:text-[#1557D6] inline-flex items-center gap-1.5"
          >
            <span>Open Rental Search Hub</span>
            <ArrowRight size={15} />
          </Link>
        </div>

        {catalogLoading ? (
          <LoadingSkeletonGrid count={4} />
        ) : catalogError ? (
          <ErrorState
            title="Unable to load live vehicles"
            message={catalogError}
            isDbError
            onRetry={() => void refreshCatalog()}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredVehicles.map((vehicle) => (
              <VehicleCard
                key={vehicle.id}
                vehicle={vehicle}
                onSelect={(id) => navigate(`/vehicle/${id}`)}
                onQuickBook={(id) => navigate(`/book/${id}`)}
              />
            ))}
          </div>
        )}
      </section>

      {/* 4. The RideHub App Section (Frost Gradient Card + Dual Phone Mockup matching 1.png) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          className="rounded-3xl border border-[#DCE6F5] p-8 sm:p-10 lg:p-12 overflow-hidden relative shadow-sm"
          style={{
            background: "linear-gradient(135deg, #DCE8FA 0%, #EFF5FF 55%, #FFFFFF 100%)",
          }}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1A6BFF] bg-white px-3 py-1 rounded-full border border-[#DCE6F5]">
                <Smartphone size={14} /> Mobile First Experience
              </div>
              <h2 className="font-heading font-extrabold text-3xl sm:text-4xl text-[#0A213F]">
                The <span className="text-[#1A6BFF]">RideHub</span> App Experience
              </h2>
              <p className="text-sm sm:text-base text-[#475569] leading-relaxed max-w-md">
                Plan, book, inspect walkarounds, and track your rentals in real time — engineered seamlessly across mobile and desktop browsers.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
                {[
                  "One-tap DigiLocker KYC submission",
                  "Conflict-checked 60m/180m ride extensions",
                  "Live digital walkaround photo protection",
                  "Instant UPI checkout & hotel vouchers",
                ].map((feat) => (
                  <div
                    key={feat}
                    className="flex items-center gap-2 bg-white/85 px-3 py-2.5 rounded-xl border border-white font-semibold text-[#0A213F]"
                  >
                    <CheckCircle2 size={15} className="text-[#16A34A] shrink-0" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Dual Phone Mockup Frame matching 1.png */}
            <div className="lg:col-span-6 flex items-center justify-center gap-4 sm:gap-5 pt-2 lg:pt-0">
              <div className="w-44 sm:w-52 rounded-[30px] bg-gradient-to-b from-[#0A213F] to-[#071830] text-white p-4 border-4 border-[#071830] shadow-xl -rotate-3 hidden sm:flex flex-col justify-between aspect-[9/16]">
                <div className="mx-auto w-16 h-1.5 rounded-full bg-white/20" />
                <div className="flex flex-col items-center text-center space-y-2.5">
                  <div className="w-12 h-12 rounded-2xl bg-[#1A6BFF] flex items-center justify-center shadow-lg shadow-blue-600/30">
                    <MapPin size={24} className="text-white" />
                  </div>
                  <p className="font-heading font-extrabold text-xl tracking-tight">RideHub</p>
                  <p className="text-[11px] text-blue-200 leading-relaxed">
                    Verified Self-Drive
                    <br />
                    Goa · Dehradun · Bengaluru
                  </p>
                </div>
                <div className="mx-auto w-14 h-1 rounded-full bg-white/30" />
              </div>

              <div className="w-56 sm:w-60 rounded-[30px] bg-white text-[#0A213F] p-4 border-4 border-[#0A213F] shadow-2xl rotate-2 flex flex-col justify-between aspect-[9/16]">
                <div className="space-y-3">
                  <div className="mx-auto w-16 h-1.5 rounded-full bg-slate-200" />
                  <div className="flex items-center justify-between text-[10px] font-bold text-[#64748B]">
                    <span>9:41</span>
                    <span className="text-[#16A34A]">● Verified Hub</span>
                  </div>
                  <p className="font-heading font-bold text-sm leading-snug pt-1">
                    Hello, Traveler 👋
                    <span className="block text-[#64748B] font-normal text-xs mt-0.5">
                      Where are you heading?
                    </span>
                  </p>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <Link
                      to="/rentals"
                      className="p-3 rounded-xl bg-[#EFF6FF] border border-blue-200 text-center space-y-1 hover:bg-blue-100 transition-colors"
                    >
                      <Car size={18} className="mx-auto text-[#1A6BFF]" />
                      <span className="block text-[11px] font-bold text-[#0A213F]">Rent Vehicle</span>
                    </Link>
                    <Link
                      to="/rides"
                      className="p-3 rounded-xl bg-green-50 border border-green-200 text-center space-y-1 hover:bg-green-100 transition-colors"
                    >
                      <KeyRound size={18} className="mx-auto text-[#16A34A]" />
                      <span className="block text-[11px] font-bold text-[#0A213F]">My Rides</span>
                    </Link>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
                    <span className="text-[10px] font-bold text-[#1A6BFF] uppercase tracking-wider block">
                      Zero Hidden Fees
                    </span>
                    <p className="text-[11px] font-semibold text-[#0A213F] leading-snug">
                      Digital walkaround &amp; instant UPI escrow refund.
                    </p>
                  </div>
                </div>
                <div className="mx-auto w-16 h-1 rounded-full bg-[#0A213F]/20" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Become a RideHub Partner Panoramic Banner matching 1.png */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-[#071830] text-white p-8 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-md">
          <img
            src="/images/hero-mountains.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-35 pointer-events-none"
          />
          <div className="relative z-10 max-w-xl space-y-2">
            <h2 className="font-heading font-bold text-2xl sm:text-3xl text-white">
              Become a RideHub Partner
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              List your fleet on HubX with server-enforced conflict locks, Aadhaar-verified renters, and transparent 30-day onboarding.
            </p>
          </div>
          <Link
            to="/hubx"
            className="relative z-10 px-6 py-3 bg-white hover:bg-slate-100 text-[#0A213F] font-heading font-bold text-sm rounded-full transition-colors inline-flex items-center gap-2 shrink-0 shadow-sm"
          >
            <span>Partner with us</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      {/* 6. Loved by people who travel (Testimonials matching 1.png) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <span className="eyebrow-label block mb-1">TRAVELER STORIES</span>
            <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[#0A213F]">
              Loved by people who travel.
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setStoryOffset((prev) => (prev - 1 + TESTIMONIALS.length) % TESTIMONIALS.length)
              }
              aria-label="Previous stories"
              className="w-9 h-9 rounded-full bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#0A213F] flex items-center justify-center cursor-pointer"
            >
              <ArrowLeft size={15} />
            </button>
            <button
              type="button"
              onClick={() => setStoryOffset((prev) => (prev + 1) % TESTIMONIALS.length)}
              aria-label="Next stories"
              className="w-9 h-9 rounded-full bg-[#1A6BFF] hover:bg-[#1557D6] text-white flex items-center justify-center cursor-pointer"
            >
              <ArrowRight size={15} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {visibleTestimonials.map((item) => (
            <div
              key={item.name}
              className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#EFF6FF] text-[#1A6BFF] font-heading font-bold flex items-center justify-center">
                    {item.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-heading font-bold text-sm text-[#0A213F]">{item.name}</p>
                    <p className="text-[11px] text-[#64748B]">{item.city}</p>
                  </div>
                </div>
                <div className="flex items-center gap-0.5 text-[#22C55E]" aria-label="5 out of 5 stars">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} size={13} className="fill-[#22C55E]" />
                  ))}
                </div>
              </div>
              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                &ldquo;{item.quote}&rdquo;
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
