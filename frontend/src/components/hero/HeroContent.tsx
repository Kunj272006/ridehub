import React from "react";

export const HeroContent: React.FC = () => {
  return (
    <div className="max-w-[620px] space-y-4 text-left">
      <h1
        className="animate-hero-fade font-heading font-bold tracking-tight leading-[1.03] text-white"
        style={{ fontSize: "clamp(2.5rem, 5.2vw, 4.75rem)" }}
      >
        Your Journey,
        <br />
        <span className="text-[#60A5FA]">Your Ride.</span>
      </h1>

      <p className="animate-hero-delay-1 animate-hero-fade text-slate-100/95 text-sm sm:text-base lg:text-[17px] leading-relaxed max-w-[540px]">
        Book rides or rent vehicles across India.
        <br className="hidden sm:inline" /> From city commutes to hill escapes — RideHub has you covered.
      </p>
    </div>
  );
};
