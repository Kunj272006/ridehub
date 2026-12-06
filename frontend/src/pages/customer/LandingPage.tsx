import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SearchState } from "../../types";
import { SearchBookingPanel } from "../../components/common/SearchBookingPanel";
import {
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Zap,
  Headphones,
  Leaf,
  Car,
  KeyRound,
  Star,
  MapPin,
} from "lucide-react";

const TESTIMONIALS = [
  {
    name: "Aman Rawat",
    city: "Dehradun",
    quote:
      "Smooth ride, professional driver and on-time service. RideHub makes weekend mountain trips stress-free.",
  },
  {
    name: "Riya Sharma",
    city: "Delhi",
    quote:
      "Rented a bike for my weekend trip to Mussoorie. Great experience and well-maintained vehicle.",
  },
  {
    name: "Karan Negi",
    city: "Rishikesh",
    quote:
      "Reliable, easy to use and perfect for spontaneous travel plans. Highly recommended!",
  },
  {
    name: "Neha Gupta",
    city: "Goa · Candolim",
    quote:
      "Doorstep Activa 6G delivery right to our beach stay, plus transparent digital inspection clarity.",
  },
];

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [storyOffset, setStoryOffset] = useState(0);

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
    <div className="space-y-14 pb-16">
      {/* 1. Screen 1 Bright Twilight Hero Banner + 2-Tab Search + 4-Item Inline Strip */}
      <section className="relative overflow-hidden text-white pt-10 sm:pt-14 pb-8 px-4 sm:px-6 lg:px-8">
        <img
          src="/images/hero-mountains.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(90deg, rgba(7,24,48,0.58) 0%, rgba(7,24,48,0.22) 52%, rgba(7,24,48,0.06) 100%)",
          }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-44 pointer-events-none"
          style={{
            background:
              "linear-gradient(180deg, rgba(242,246,252,0) 0%, rgba(242,246,252,0.88) 72%, rgba(242,246,252,1) 100%)",
          }}
        />

        <div className="max-w-6xl mx-auto relative z-10 space-y-8">
          <div className="max-w-xl space-y-2.5 pt-2">
            <span className="eyebrow-label-dark block text-blue-100/95">TRAVEL BEYOND ROUTINES</span>
            <h1 className="font-heading font-extrabold text-4xl sm:text-5xl lg:text-[54px] tracking-tight leading-[1.06] text-white drop-shadow-sm">
              Go where life
              <br />
              takes <span className="text-[#22C55E]">you.</span>
            </h1>
            <p className="text-white/95 text-sm sm:text-base max-w-md leading-relaxed drop-shadow-xs">
              Rides for today. Vehicles for tomorrow. Discover a premium way to move, travel and explore.
            </p>
          </div>

          <SearchBookingPanel onSearch={handleSearchSubmit} />

          {/* 4-Column Inline Value Strip directly matching 1.png */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-0 lg:divide-x lg:divide-slate-300/70 pt-3 text-[#0A213F]">
            {[
              {
                icon: Zap,
                title: "Flexible Options",
                sub: "Ride or self-drive, your call.",
              },
              {
                icon: ShieldCheck,
                title: "Trusted & Verified",
                sub: "Safe journeys, always.",
              },
              {
                icon: Headphones,
                title: "Travel Support",
                sub: "Here when you need us.",
              },
              {
                icon: Leaf,
                title: "Explore More",
                sub: "Cars, bikes and more.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-center gap-3 px-2 lg:px-5 first:lg:pl-2"
                >
                  <div className="w-9 h-9 rounded-full bg-white/80 text-[#0A213F] flex items-center justify-center shrink-0 shadow-xs">
                    <Icon size={17} />
                  </div>
                  <div className="min-w-0">
                    <p className="font-heading font-bold text-xs sm:text-sm text-[#0A213F] truncate">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-[#475569] truncate">{item.sub}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2. Journeys for every plan (3 Scenic Photo Cards matching 1.png) */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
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

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              title: "City Travel",
              subtitle: "For the everyday.",
              image: "/images/journey-city.jpg",
              to: "/explore?type=scooty",
            },
            {
              title: "Weekend Getaways",
              subtitle: "Short trips, bigger stories.",
              image: "/images/journey-weekend.jpg",
              to: "/explore?type=bike",
            },
            {
              title: "Long Drives",
              subtitle: "For the road that goes on.",
              image: "/images/journey-longdrive.jpg",
              to: "/explore?type=car",
            },
          ].map((card) => (
            <Link
              key={card.title}
              to={card.to}
              className="group relative rounded-2xl overflow-hidden aspect-[16/10] shadow-md block border border-white/70"
            >
              <img
                src={card.image}
                alt={card.title}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#071830]/88 via-[#071830]/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 flex items-end justify-between gap-3 text-white">
                <div>
                  <h3 className="font-heading font-bold text-lg sm:text-xl leading-snug">
                    {card.title}
                  </h3>
                  <p className="text-xs text-slate-200 mt-0.5">{card.subtitle}</p>
                </div>
                <span className="w-8 h-8 rounded-full bg-white/15 group-hover:bg-[#1A6BFF] border border-white/40 text-white flex items-center justify-center shrink-0 transition-colors">
                  <ArrowRight size={14} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. The RideHub App Section (Frost Sky Card + Play/App Store + Dual iPhones matching 1.png) */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          className="rounded-3xl border border-[#DCE6F5] px-8 sm:px-12 py-8 sm:py-10 overflow-hidden relative shadow-sm"
          style={{
            background: "linear-gradient(135deg, #DCE8FA 0%, #EEF4FD 52%, #FFFFFF 100%)",
          }}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-5">
              <h2 className="font-heading font-extrabold text-3xl sm:text-4xl text-[#0A213F]">
                The <span className="text-[#1A6BFF]">RideHub</span> App
              </h2>
              <p className="text-sm sm:text-base text-[#334155] leading-relaxed max-w-sm">
                Plan, book and manage your trips — anytime, anywhere.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/explore"
                  className="bg-[#0A1322] hover:bg-[#162236] text-white px-4 py-2 rounded-xl flex items-center gap-2.5 shadow-sm transition-colors"
                >
                  <span className="text-lg leading-none">▶</span>
                  <span className="text-left leading-tight">
                    <span className="block text-[9px] uppercase tracking-wider text-slate-300">
                      Get it on
                    </span>
                    <span className="block text-xs font-bold">Google Play</span>
                  </span>
                </Link>
                <Link
                  to="/rentals"
                  className="bg-[#0A1322] hover:bg-[#162236] text-white px-4 py-2 rounded-xl flex items-center gap-2.5 shadow-sm transition-colors"
                >
                  <span className="text-base leading-none"></span>
                  <span className="text-left leading-tight">
                    <span className="block text-[9px] text-slate-300">Download on the</span>
                    <span className="block text-xs font-bold">App Store</span>
                  </span>
                </Link>
              </div>
            </div>

            {/* Dual Overlapping Angled iPhones matching 1.png */}
            <div className="lg:col-span-6 flex items-center justify-center lg:justify-end gap-4 sm:gap-5">
              <div className="w-40 sm:w-44 rounded-[30px] bg-gradient-to-b from-[#0A213F] to-[#061326] text-white p-4 border-4 border-[#071830] shadow-2xl -rotate-6 hidden sm:flex flex-col justify-between aspect-[9/16]">
                <div className="flex items-center justify-between text-[9px] font-semibold text-slate-300 px-1">
                  <span>9:41</span>
                  <span className="w-10 h-1.5 rounded-full bg-black/50" />
                  <span>•••</span>
                </div>
                <div className="flex flex-col items-center text-center space-y-2">
                  <div className="w-11 h-11 rounded-2xl bg-[#1A6BFF] flex items-center justify-center shadow-lg shadow-blue-600/35">
                    <MapPin size={22} className="text-white" />
                  </div>
                  <p className="font-heading font-extrabold text-lg tracking-tight">RideHub®</p>
                </div>
                <div className="mx-auto w-12 h-1 rounded-full bg-white/30" />
              </div>

              <div className="w-48 sm:w-52 rounded-[30px] bg-white text-[#0A213F] p-4 border-4 border-[#1E293B] shadow-2xl rotate-6 flex flex-col justify-between aspect-[9/16]">
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[9px] font-bold text-[#64748B] px-1">
                    <span>9:41</span>
                    <span className="w-10 h-1.5 rounded-full bg-slate-900" />
                    <span>5G</span>
                  </div>
                  <p className="font-heading font-bold text-xs sm:text-sm leading-snug pt-1">
                    Hello, Traveler 👋
                    <span className="block text-[#64748B] font-normal text-[11px] mt-0.5">
                      Where are you going?
                    </span>
                  </p>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <Link
                      to="/rides"
                      className="p-2.5 rounded-xl bg-[#EFF6FF] border border-blue-200 text-center space-y-1 hover:bg-blue-100 transition-colors"
                    >
                      <Car size={16} className="mx-auto text-[#1A6BFF]" />
                      <span className="block text-[10px] font-bold text-[#0A213F] leading-tight">
                        Book a Ride
                      </span>
                      <span className="block text-[8px] text-[#64748B]">With a driver</span>
                    </Link>
                    <Link
                      to="/rentals"
                      className="p-2.5 rounded-xl bg-green-50 border border-green-200 text-center space-y-1 hover:bg-green-100 transition-colors"
                    >
                      <KeyRound size={16} className="mx-auto text-[#16A34A]" />
                      <span className="block text-[10px] font-bold text-[#0A213F] leading-tight">
                        Rent a Vehicle
                      </span>
                      <span className="block text-[8px] text-[#64748B]">Self-drive</span>
                    </Link>
                  </div>
                </div>
                <div className="mx-auto w-14 h-1 rounded-full bg-slate-300" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Become a RideHub Partner Panoramic Banner matching 1.png */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-[#071830] text-white px-8 py-8 sm:px-10 sm:py-9 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-md">
          <img
            src="/images/hero-mountains.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-50 pointer-events-none"
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "linear-gradient(90deg, rgba(7,24,48,0.88) 0%, rgba(7,24,48,0.45) 60%, rgba(7,24,48,0.25) 100%)",
            }}
          />
          <div className="relative z-10 max-w-md space-y-1.5">
            <h2 className="font-heading font-bold text-2xl sm:text-3xl text-white">
              Become a RideHub Partner
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              List your vehicle or driving service and be part of a premium travel network.
            </p>
          </div>
          <Link
            to="/hubx"
            className="relative z-10 px-6 py-3 bg-white hover:bg-slate-100 text-[#0A213F] font-heading font-bold text-sm rounded-full transition-colors inline-flex items-center gap-2 shrink-0 shadow-sm"
          >
            <span>Partner with us</span>
            <ArrowRight size={15} />
          </Link>
        </div>
      </section>

      {/* 5. Loved by people who travel (Testimonials matching 1.png) */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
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
              className="w-9 h-9 rounded-full bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#0A213F] flex items-center justify-center cursor-pointer shadow-xs"
            >
              <ArrowLeft size={15} />
            </button>
            <button
              type="button"
              onClick={() => setStoryOffset((prev) => (prev + 1) % TESTIMONIALS.length)}
              aria-label="Next stories"
              className="w-9 h-9 rounded-full bg-[#1A6BFF] hover:bg-[#1557D6] text-white flex items-center justify-center cursor-pointer shadow-sm"
            >
              <ArrowRight size={15} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {visibleTestimonials.map((item) => (
            <div
              key={item.name}
              className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#0A213F] to-[#1A6BFF] text-white font-heading font-bold flex items-center justify-center shrink-0">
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
