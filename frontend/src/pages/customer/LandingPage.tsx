import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SearchState } from "../../types";
import { HeroBackground } from "../../components/hero/HeroBackground";
import { HeroContent } from "../../components/hero/HeroContent";
import { TrustIndicators } from "../../components/hero/TrustIndicators";
import { SearchBookingPanel } from "../../components/common/SearchBookingPanel";
import { ArrowRight, ArrowLeft, Car, Star, MapPin, CheckCircle2, Clock } from "lucide-react";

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
          className="rounded-3xl border border-[#D4E1F0] px-7 sm:px-12 py-10 sm:py-12 overflow-hidden relative shadow-sm"
          style={{
            background: "linear-gradient(135deg, #EAF2FC 0%, #F8FBFF 52%, #FFFFFF 100%)",
          }}
        >
          {/* Subtle ambient radial glow behind phones */}
          <div
            aria-hidden="true"
            className="hidden lg:block absolute right-10 top-1/2 -translate-y-1/2 w-[380px] h-[380px] rounded-full pointer-events-none opacity-75"
            style={{
              background: "radial-gradient(circle, rgba(37,99,235,0.14) 0%, rgba(219,234,254,0) 70%)",
            }}
          />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#DBEAFE] text-[#2563EB] text-[11px] font-bold uppercase tracking-wider">
                Mobile Companion
              </span>

              <h2 className="font-heading font-extrabold text-3xl sm:text-4xl text-[#172B45] leading-tight">
                The <span className="text-[#2563EB]">RideHub</span> App Experience
              </h2>

              <p className="text-sm sm:text-base text-[#52677F] leading-relaxed max-w-md">
                Book rides in seconds, verify your identity once, and track live pickups from hub to destination on mobile or desktop.
              </p>

              <ul className="space-y-2.5 text-xs sm:text-sm text-[#172B45] font-medium pt-1">
                {[
                  "Real-time pickup countdown & live route tracking",
                  "One-time paperless KYC & instant digital receipts",
                  "24×7 roadside & trip support right in your pocket",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2.5">
                    <CheckCircle2 size={16} className="text-[#16A34A] shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to="/explore"
                  className="px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs sm:text-sm font-bold rounded-xl shadow-md shadow-blue-600/20 transition-colors inline-flex items-center gap-2"
                >
                  <span>Book a Ride</span>
                  <ArrowRight size={15} />
                </Link>
                <Link
                  to="/verify"
                  className="px-5 py-2.5 bg-[#FFFFFF] hover:bg-[#EAF2FC] text-[#172B45] border border-[#D4E1F0] text-xs sm:text-sm font-semibold rounded-xl transition-colors inline-flex items-center gap-2"
                >
                  <span>Verify KYC</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 flex items-center justify-center lg:justify-end gap-5">
              {/* Back Phone: Brand Splash + Route Pill */}
              <div className="w-44 sm:w-48 rounded-[34px] bg-gradient-to-b from-[#172B45] to-[#0F172A] text-white p-4 border-[5px] border-[#0A1322] shadow-2xl -rotate-3 hidden sm:flex flex-col justify-between aspect-[9/17]">
                <div className="mx-auto w-14 h-3 rounded-full bg-black/60" />
                <div className="flex flex-col items-center text-center space-y-3">
                  <img
                    src="/logo-ridehub.png"
                    alt="RideHub"
                    className="h-14 w-auto object-contain"
                  />
                  <div className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-medium text-blue-100">
                    Goa · Dehradun · Bengaluru
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="p-2.5 rounded-xl bg-white/10 border border-white/10 text-left">
                    <p className="text-[9px] uppercase tracking-wider text-blue-200 font-semibold">
                      Next Trip
                    </p>
                    <p className="text-[11px] font-bold text-white truncate">
                      Dehradun → Mussoorie
                    </p>
                  </div>
                  <div className="mx-auto w-14 h-1 rounded-full bg-white/25" />
                </div>
              </div>

              {/* Front Phone: Live Ride Card Mockup */}
              <div className="w-52 sm:w-56 rounded-[34px] bg-[#FFFFFF] text-[#172B45] p-4 border-[5px] border-[#172B45] shadow-2xl rotate-2 flex flex-col justify-between aspect-[9/17]">
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[10px] font-bold text-[#52677F] px-1">
                    <span>9:41</span>
                    <span className="w-12 h-3 rounded-full bg-[#172B45]" />
                    <span className="text-[#16A34A]">5G</span>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div>
                      <p className="font-heading font-bold text-sm leading-tight">Hi, Traveler</p>
                      <p className="text-[10px] text-[#52677F]">Ready for pickup</p>
                    </div>
                    <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-green-50 text-[#16A34A] border border-green-200">
                      ● Live
                    </span>
                  </div>

                  {/* Active Route Mini-Card */}
                  <div className="p-3 rounded-2xl bg-[#EAF2FC] border border-[#D4E1F0] space-y-2">
                    <div className="flex items-start gap-2">
                      <MapPin size={13} className="text-[#2563EB] shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold text-[#172B45] truncate">Panaji Hub</p>
                        <p className="text-[9px] text-[#52677F] truncate">→ Calangute Beach</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[10px] pt-1 border-t border-[#D4E1F0]">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#2563EB]">
                        <Clock size={11} /> 12 mins away
                      </span>
                      <span className="font-bold text-[#172B45]">₹499</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to="/rides"
                      className="p-2.5 rounded-xl bg-[#2563EB] text-white text-center space-y-1 hover:bg-[#1D4ED8] transition-colors"
                    >
                      <Car size={15} className="mx-auto" />
                      <span className="block text-[10px] font-bold">Book Ride</span>
                    </Link>
                    <Link
                      to="/rides"
                      className="p-2.5 rounded-xl bg-[#F8FBFF] border border-[#D4E1F0] text-center space-y-1 hover:bg-[#EAF2FC] transition-colors"
                    >
                      <MapPin size={15} className="mx-auto text-[#2563EB]" />
                      <span className="block text-[10px] font-bold text-[#172B45]">My Rides</span>
                    </Link>
                  </div>
                </div>

                <div className="mx-auto w-16 h-1 rounded-full bg-[#D4E1F0]" />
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
