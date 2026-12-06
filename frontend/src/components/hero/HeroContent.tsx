import React from "react";
import { Mountain } from "lucide-react";

export const HeroContent: React.FC = () => {
  return (
    <div className="max-w-[620px] space-y-4 text-left">
      <div className="animate-hero-fade inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0F172A]/60 border border-white/20 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-100">
        <Mountain size={14} className="text-[#60A5FA] shrink-0" />
        <span>Explore More With RideHub</span>
      </div>

      <h1
        className="animate-hero-fade animate-hero-delay-1 font-heading font-bold tracking-tight leading-[1.03] text-white"
        style={{ fontSize: "clamp(2.5rem, 5.2vw, 4.75rem)" }}
      >
        Your Journey,
        <br />
        <span className="text-[#60A5FA]">Your Ride.</span>
      </h1>

      <p className="animate-hero-fade animate-hero-delay-2 text-slate-100/95 text-sm sm:text-base lg:text-[17px] leading-relaxed max-w-[540px]">
        Book rides or rent vehicles across India.
        <br className="hidden sm:inline" /> From city commutes to hill escapes — RideHub has you covered.
      </p>
    </div>
  );
};
