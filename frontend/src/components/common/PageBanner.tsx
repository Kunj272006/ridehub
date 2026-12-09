import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Check } from "lucide-react";

interface PageBannerProps {
  title: string;
  accentWord?: string;
  subtitle?: string;
  eyebrow?: string;
  backTo?: string;
  backLabel?: string;
  breadcrumbs?: Array<{ label: string; to?: string }>;
  successBadge?: boolean;
  rightBadge?: React.ReactNode;
  centerTitle?: boolean;
  children?: React.ReactNode;
}

export const PageBanner: React.FC<PageBannerProps> = ({
  title,
  accentWord,
  subtitle,
  eyebrow,
  backTo,
  backLabel = "Back",
  breadcrumbs,
  successBadge = false,
  rightBadge,
  centerTitle = false,
  children,
}) => {
  const renderTitle = () => {
    if (!accentWord || !title.includes(accentWord)) {
      return title;
    }
    const idx = title.indexOf(accentWord);
    const before = title.slice(0, idx);
    const after = title.slice(idx + accentWord.length);
    return (
      <>
        {before}
        <span className="text-[#3B82F6]">{accentWord}</span>
        {after}
      </>
    );
  };

  const backdropMask = children
    ? "linear-gradient(to bottom, #000000 0%, #000000 calc(100% - 64px), rgba(0,0,0,0.88) calc(100% - 48px), rgba(0,0,0,0.58) calc(100% - 30px), rgba(0,0,0,0.22) calc(100% - 14px), transparent 100%)"
    : "linear-gradient(to bottom, #000000 0%, #000000 calc(100% - 76px), rgba(0,0,0,0.90) calc(100% - 58px), rgba(0,0,0,0.64) calc(100% - 40px), rgba(0,0,0,0.32) calc(100% - 24px), rgba(0,0,0,0.08) calc(100% - 10px), transparent 100%)";

  const featherMask = "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.55) 45%, #000000 100%)";

  return (
    <div className="relative overflow-hidden bg-[#F8FAFC] text-white">
      {/* Masked Scenic Backdrop fading smoothly into #F8FAFC canvas without harsh overlay seams */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[#0A1930] pointer-events-none select-none"
        style={{
          maskImage: backdropMask,
          WebkitMaskImage: backdropMask,
        }}
      >
        {/* Panoramic Himalayan Highway Photography matching Homepage & Scenic Design System */}
        <img
          src="/images/scenic-banner.jpg"
          alt=""
          className="w-full h-full object-cover object-[center_78%]"
        />

        {/* Deep Navy Left-to-Right Cinematic Scrim for Crisp Typography + Vibrant Right Mountain Sky */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(95deg, rgba(8,22,44,0.88) 0%, rgba(12,31,61,0.52) 46%, rgba(15,23,42,0.10) 100%)",
          }}
        />
        <div
          className="absolute inset-x-0 top-0 h-24"
          style={{
            background: "linear-gradient(180deg, rgba(7,18,38,0.55) 0%, rgba(7,18,38,0) 100%)",
          }}
        />
      </div>

      {/* Atmospheric Edge Blur + Subtle Mist Cushion so road texture softens natively into #F8FAFC */}
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 bottom-0 pointer-events-none backdrop-blur-[5px] ${
          children ? "h-12 sm:h-14" : "h-16 sm:h-20"
        }`}
        style={{
          background:
            "linear-gradient(180deg, rgba(248,250,252,0) 0%, rgba(241,245,251,0.38) 55%, rgba(248,250,252,0.86) 100%)",
          maskImage: featherMask,
          WebkitMaskImage: featherMask,
        }}
      />

      <div
        className={`relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 pt-24 sm:pt-28 ${
          children ? "pb-14 sm:pb-16" : "pb-24 sm:pb-28"
        }`}
      >
        {(backTo || (breadcrumbs && breadcrumbs.length > 0)) && (
          <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-200 mb-4">
            {backTo && (
              <Link
                to={backTo}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/12 hover:bg-white/20 backdrop-blur-md border border-white/20 text-white transition-colors font-semibold"
              >
                <ArrowLeft size={13} />
                <span>{backLabel}</span>
              </Link>
            )}
            {breadcrumbs && breadcrumbs.length > 0 && (
              <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5">
                {breadcrumbs.map((bc, idx) => (
                  <React.Fragment key={bc.label}>
                    {idx > 0 && <span className="text-slate-400">›</span>}
                    {bc.to ? (
                      <Link to={bc.to} className="hover:text-white transition-colors font-medium text-slate-200">
                        {bc.label}
                      </Link>
                    ) : (
                      <span className="text-white font-semibold">{bc.label}</span>
                    )}
                  </React.Fragment>
                ))}
              </nav>
            )}
          </div>
        )}

        <div
          className={`flex flex-col sm:flex-row ${
            centerTitle ? "items-center text-center justify-center" : "sm:items-end justify-between"
          } gap-4`}
        >
          <div className={`space-y-2.5 ${centerTitle ? "max-w-2xl mx-auto" : "max-w-3xl"}`}>
            {successBadge && (
              <div className="w-14 h-14 rounded-full bg-[#16A34A] text-white flex items-center justify-center mx-auto mb-3 shadow-lg ring-4 ring-white/20">
                <Check size={28} strokeWidth={3} />
              </div>
            )}
            {eyebrow && (
              <div className={`flex items-center gap-3 ${centerTitle ? "justify-center" : ""}`}>
                <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#93C5FD]">
                  {eyebrow}
                </span>
                <span className="w-7 h-[2px] rounded-full bg-[#2563EB] inline-block" aria-hidden="true" />
              </div>
            )}
            <h1 className="font-heading text-3xl sm:text-4xl lg:text-[46px] font-extrabold text-white tracking-[-0.025em] leading-[1.08] drop-shadow-xs">
              {renderTitle()}
            </h1>
            {subtitle && (
              <p className="text-xs sm:text-sm lg:text-[15px] text-slate-200/90 leading-relaxed max-w-2xl">
                {subtitle}
              </p>
            )}
          </div>
          {rightBadge && !centerTitle && <div className="shrink-0">{rightBadge}</div>}
        </div>

        {children && <div className="mt-7">{children}</div>}
      </div>
    </div>
  );
};
