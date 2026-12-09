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
        <span className="text-[#2563EB]">{accentWord}</span>
        {after}
      </>
    );
  };

  return (
    <div
      className="relative overflow-hidden border-b border-[#D4E1F0]/70 text-[#172B45]"
      style={{
        background:
          "linear-gradient(135deg, #F0F6FF 0%, #EAF2FC 48%, #F8FAFC 100%)",
      }}
    >
      {/* Subtle misty Himalayan atmospheric wash matching the homepage hero palette */}
      <img
        src="/images/hero-himalayan-rider.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-center opacity-[0.07] pointer-events-none select-none"
      />
      <div
        aria-hidden="true"
        className="hidden sm:block absolute -top-24 right-8 w-[340px] h-[340px] rounded-full pointer-events-none opacity-80"
        style={{
          background:
            "radial-gradient(circle, rgba(37,99,235,0.12) 0%, rgba(219,234,254,0) 70%)",
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-10 pointer-events-none"
        style={{
          background:
            "linear-gradient(180deg, rgba(248,250,252,0) 0%, rgba(248,250,252,1) 100%)",
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8 sm:pt-8 sm:pb-10">
        {(backTo || (breadcrumbs && breadcrumbs.length > 0)) && (
          <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#52677F] mb-3.5">
            {backTo && (
              <Link
                to={backTo}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/85 hover:bg-white border border-[#D4E1F0] text-[#172B45] transition-colors font-semibold shadow-2xs"
              >
                <ArrowLeft size={13} className="text-[#2563EB]" />
                <span>{backLabel}</span>
              </Link>
            )}
            {breadcrumbs && breadcrumbs.length > 0 && (
              <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5">
                {breadcrumbs.map((bc, idx) => (
                  <React.Fragment key={bc.label}>
                    {idx > 0 && <span className="text-[#94A3B8]">›</span>}
                    {bc.to ? (
                      <Link to={bc.to} className="hover:text-[#2563EB] transition-colors font-medium">
                        {bc.label}
                      </Link>
                    ) : (
                      <span className="text-[#172B45] font-semibold">{bc.label}</span>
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
          <div className={`space-y-2 ${centerTitle ? "max-w-2xl mx-auto" : "max-w-3xl"}`}>
            {successBadge && (
              <div className="w-14 h-14 rounded-full bg-[#16A34A] text-white flex items-center justify-center mx-auto mb-3 shadow-lg ring-4 ring-emerald-100">
                <Check size={28} strokeWidth={3} />
              </div>
            )}
            {eyebrow && (
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#DBEAFE] text-[#2563EB] text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.12em]">
                {eyebrow}
              </span>
            )}
            <h1 className="font-heading text-2xl sm:text-3xl lg:text-[38px] font-extrabold text-[#172B45] tracking-[-0.025em] leading-[1.12]">
              {renderTitle()}
            </h1>
            {subtitle && (
              <p className="text-xs sm:text-sm lg:text-[15px] text-[#52677F] leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>
          {rightBadge && !centerTitle && <div className="shrink-0">{rightBadge}</div>}
        </div>

        {children && <div className="mt-6">{children}</div>}
      </div>
    </div>
  );
};
