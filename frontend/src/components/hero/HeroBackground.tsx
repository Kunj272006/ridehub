import React from "react";

export const HeroBackground: React.FC = () => {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none select-none" aria-hidden="true">
      {/* Real Himalayan mountain-road motorcycle photograph, horizontally framed so rider sits on right */}
      <img
        src="/images/hero-himalayan-rider.jpg"
        alt=""
        loading="eager"
        decoding="async"
        className="w-full h-full object-cover object-[28%_center] sm:object-[25%_center] -scale-x-100 animate-hero-photo"
      />
      {/* Smooth directional dark overlay on left for text & booking readability while preserving mountain light and rider on right */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(90deg, rgba(15,23,42,0.72) 0%, rgba(15,23,42,0.50) 38%, rgba(15,23,42,0.22) 62%, rgba(15,23,42,0.06) 84%, rgba(15,23,42,0.02) 100%)",
        }}
      />
      {/* Mobile-focused subtle bottom readability scrim without hiding rider */}
      <div
        className="absolute inset-0 lg:hidden"
        style={{
          background:
            "linear-gradient(180deg, rgba(15,23,42,0.45) 0%, rgba(15,23,42,0.18) 45%, rgba(15,23,42,0.68) 100%)",
        }}
      />
      {/* Top hairline scrim for transparent navbar legibility + seamless transition into #F8FAFC below */}
      <div
        className="absolute inset-x-0 top-0 h-28"
        style={{
          background: "linear-gradient(180deg, rgba(15,23,42,0.52) 0%, transparent 100%)",
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-20"
        style={{
          background: "linear-gradient(180deg, transparent 0%, rgba(248,250,252,0.92) 85%, #F8FAFC 100%)",
        }}
      />
    </div>
  );
};
