import React from "react";
import { Zap, ShieldCheck, Headphones, Tag } from "lucide-react";

const TRUST_ITEMS = [
  { icon: Zap, title: "Instant Booking", sub: "Book in seconds." },
  { icon: ShieldCheck, title: "Verified Vehicles", sub: "Safe and reliable." },
  { icon: Headphones, title: "24×7 Support", sub: "Always here for you." },
  { icon: Tag, title: "Best Prices", sub: "Transparent and fair." },
];

export const TrustIndicators: React.FC = () => {
  return (
    <div className="animate-hero-fade animate-hero-delay-3 grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-3 pt-2 max-w-3xl text-white">
      {TRUST_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <div key={item.title} className="flex items-start gap-2.5">
            <Icon size={17} strokeWidth={1.9} className="text-white/90 shrink-0 mt-0.5" />
            <div className="min-w-0 leading-tight">
              <p className="text-xs sm:text-[13px] font-semibold text-white truncate">
                {item.title}
              </p>
              <p className="text-[11px] text-slate-200/85 truncate mt-0.5">{item.sub}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
};
