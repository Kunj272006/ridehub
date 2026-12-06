import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SearchState } from "../../types";
import { HeroBackground } from "../../components/hero/HeroBackground";
import { HeroContent } from "../../components/hero/HeroContent";
import { TrustIndicators } from "../../components/hero/TrustIndicators";
import { SearchBookingPanel } from "../../components/common/SearchBookingPanel";
import { ArrowRight, ArrowLeft, Car, KeyRound, Star, MapPin } from "lucide-react";

const TESTIMONIALS = [
  {
    name: "Aman Rawat",
    city: "Dehradun",
    quote:
      "Smooth pickup on Rajpur Road, spotless vehicle, and quick digital verification before heading to Mussoorie.",
  },
  {
    name: "Riya Sharma",
    city: "Goa · Panaji",
    quote:
      "Booked a Hunter 350 for our coastal ride. Clear pricing upfront and transparent walkaround inspection.",
  },
  {
    name: "Karan Negi",
    city: "Bengaluru",
    quote:
      "Fast OTP sign-in and easy hour-by-hour scheduling. Perfect for short city hops and weekend plans.",
  },
  {
    name: "Neha Gupta",
    city: "Rishikesh",
    quote:
      "Trusted hubs and straightforward booking steps without hidden charges or last-minute surprises.",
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
    <div className="space-y-16 pb-16">
      {/* 1. Cinematic Full-Width Himalayan Hero (85–95vh) */}
      <section className="relative min-h-[88vh] flex flex-col justify-center bg-[#0F172A] text-white pt-24 pb-16 px-4 sm:px-6 lg:px-8">
        <HeroBackground />

        <div className="max-w-7xl w-full mx-auto relative z-10 space-y-7">
          <HeroContent />
          <SearchBookingPanel onSearch={handleSearchSubmit} />
          <TrustIndicators />
        </div>
      </section>

      {/* 2. Journeys for every plan */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="eyebrow-label block mb-1">EXPLORE YOUR WAY</span>
            <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[#0F172A]">
              Journeys for every plan.
            </h2>
          </div>
          <Link
            to="/explore"
            className="text-xs sm:text-sm font-bold text-[#2563EB] hover:text-[#1D4ED8] inline-flex items-center gap-1.5"
          >
            <span>Explore all options</span>
            <ArrowRight size={15} />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              title: "City Travel",
              subtitle: "For effortless metro and daily hops.",
              image: "/images/journey-city.jpg",
              to: "/explore?type=scooty",
            },
            {
              title: "Weekend Getaways",
              subtitle: "Mountain passes and coastal roads.",
              image: "/images/journey-weekend.jpg",
              to: "/explore?type=bike",
            },
            {
              title: "Long Drives",
              subtitle: "Open highways and self-drive SUVs.",
              image: "/images/journey-longdrive.jpg",
              to: "/explore?type=car",
            },
          ].map((card) => (
            <Link
              key={card.title}
              to={card.to}
              className="group relative rounded-2xl overflow-hidden aspect-[16/10] shadow-md block border border-[#E2E8F0]"
            >
              <img
                src={card.image}
                alt={card.title}
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/85 via-[#0F172A]/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 flex items-end justify-between gap-3 text-white">
                <div>
                  <h3 className="font-heading font-bold text-lg sm:text-xl leading-snug">
                    {card.title}
                  </h3>
                  <p className="text-xs text-slate-200 mt-0.5">{card.subtitle}</p>
                </div>
                <span className="w-9 h-9 rounded-full bg-white/15 group-hover:bg-[#2563EB] border border-white/35 text-white flex items-center justify-center shrink-0 transition-colors">
                  <ArrowRight size={15} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Mobile Experience Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          className="rounded-2xl border border-[#E2E8F0] px-8 sm:px-12 py-10 overflow-hidden relative shadow-xs"
          style={{
            background: "linear-gradient(135deg, #EFF6FF 0%, #F8FAFC 55%, #FFFFFF 100%)",
          }}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-5">
              <h2 className="font-heading font-bold text-3xl sm:text-4xl text-[#0F172A]">
                The <span className="text-[#2563EB]">RideHub</span> App Experience
              </h2>
              <p className="text-sm sm:text-base text-[#64748B] leading-relaxed max-w-md">
                Plan routes, verify documents once, and manage every booking in real time across desktop and mobile.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/explore"
                  className="px-5 py-2.5 bg-[#0F172A] hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors inline-flex items-center gap-2"
                >
                  <span>Explore Fleet</span>
                  <ArrowRight size={15} />
                </Link>
                <Link
                  to="/rentals"
                  className="px-5 py-2.5 bg-white hover:bg-slate-50 text-[#0F172A] border border-[#E2E8F0] text-xs sm:text-sm font-semibold rounded-xl transition-colors inline-flex items-center gap-2"
                >
                  <span>Plan a Rental</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 flex items-center justify-center lg:justify-end gap-4 sm:gap-5">
              <div className="w-40 sm:w-44 rounded-[28px] bg-[#0F172A] text-white p-4 border-4 border-slate-900 shadow-xl -rotate-3 hidden sm:flex flex-col justify-between aspect-[9/16]">
                <div className="mx-auto w-12 h-1 rounded-full bg-white/20" />
                <div className="flex flex-col items-center text-center space-y-2.5">
                  <div className="w-11 h-11 rounded-xl bg-[#2563EB] flex items-center justify-center">
                    <MapPin size={22} className="text-white" />
                  </div>
                  <p className="font-heading font-bold text-lg tracking-tight">RideHub</p>
                </div>
                <div className="mx-auto w-12 h-1 rounded-full bg-white/25" />
              </div>

              <div className="w-48 sm:w-52 rounded-[28px] bg-white text-[#0F172A] p-4 border-4 border-[#0F172A] shadow-xl rotate-3 flex flex-col justify-between aspect-[9/16]">
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[10px] font-semibold text-[#64748B]">
                    <span>9:41</span>
                    <span className="text-[#16A34A]">● Verified</span>
                  </div>
                  <p className="font-heading font-bold text-sm leading-snug pt-1">
                    Ready to travel
                    <span className="block text-[#64748B] font-normal text-xs mt-0.5">
                      Choose your ride mode
                    </span>
                  </p>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <Link
                      to="/rides"
                      className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-center space-y-1 hover:bg-blue-100 transition-colors"
                    >
                      <Car size={16} className="mx-auto text-[#2563EB]" />
                      <span className="block text-[10px] font-bold text-[#0F172A]">Book Ride</span>
                    </Link>
                    <Link
                      to="/rentals"
                      className="p-2.5 rounded-xl bg-slate-50 border border-[#E2E8F0] text-center space-y-1 hover:bg-slate-100 transition-colors"
                    >
                      <KeyRound size={16} className="mx-auto text-[#0F172A]" />
                      <span className="block text-[10px] font-bold text-[#0F172A]">Rent Self-Drive</span>
                    </Link>
                  </div>
                </div>
                <div className="mx-auto w-14 h-1 rounded-full bg-slate-200" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Become a RideHub Partner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-2xl bg-[#0F172A] text-white px-8 py-9 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-md">
          <img
            src="/images/hero-himalayan-rider.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-right opacity-35 -scale-x-100 pointer-events-none"
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "linear-gradient(90deg, rgba(15,23,42,0.92) 0%, rgba(15,23,42,0.72) 55%, rgba(15,23,42,0.35) 100%)",
            }}
          />
          <div className="relative z-10 max-w-lg space-y-1.5">
            <h2 className="font-heading font-bold text-2xl sm:text-3xl text-white">
              Become a RideHub Partner
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              List your garage fleet or driving service on HubX with automated conflict protection and digital walkaround records.
            </p>
          </div>
          <Link
            to="/hubx"
            className="relative z-10 px-6 py-3 bg-white hover:bg-slate-100 text-[#0F172A] font-heading font-bold text-sm rounded-xl transition-colors inline-flex items-center gap-2 shrink-0 shadow-sm"
          >
            <span>Partner with us</span>
            <ArrowRight size={15} />
          </Link>
        </div>
      </section>

      {/* 5. Traveler Stories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <span className="eyebrow-label block mb-1">TRAVELER STORIES</span>
            <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[#0F172A]">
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
              className="w-9 h-9 rounded-full bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#0F172A] flex items-center justify-center cursor-pointer"
            >
              <ArrowLeft size={15} />
            </button>
            <button
              type="button"
              onClick={() => setStoryOffset((prev) => (prev + 1) % TESTIMONIALS.length)}
              aria-label="Next stories"
              className="w-9 h-9 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white flex items-center justify-center cursor-pointer"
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
                  <div className="w-10 h-10 rounded-full bg-[#0F172A] text-white font-heading font-bold flex items-center justify-center shrink-0">
                    {item.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-heading font-bold text-sm text-[#0F172A]">{item.name}</p>
                    <p className="text-[11px] text-[#64748B]">{item.city}</p>
                  </div>
                </div>
                <div className="flex items-center gap-0.5 text-[#16A34A]" aria-label="5 out of 5 stars">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} size={13} className="fill-[#16A34A]" />
                  ))}
                </div>
              </div>
              <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
                &ldquo;{item.quote}&rdquo;
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
