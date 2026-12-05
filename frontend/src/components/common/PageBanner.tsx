import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Check } from "lucide-react";

interface PageBannerProps {
  title: string;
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
  return (
    <div className="relative overflow-hidden bg-[#0A213F] text-white">
      {/* Scenic twilight mountain backdrop matching RideHub screen headers */}
      <img
        src="/images/hero-mountains.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-center opacity-75 pointer-events-none select-none"
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(180deg, rgba(7,24,48,0.82) 0%, rgba(10,33,63,0.58) 55%, rgba(242,246,252,1) 100%)",
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8 sm:pt-8 sm:pb-10">
        {(backTo || (breadcrumbs && breadcrumbs.length > 0)) && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-blue-100/90 mb-3">
            {backTo && (
              <Link
                to={backTo}
                className="inline-flex items-center gap-1.5 hover:text-white transition-colors font-medium"
              >
                <ArrowLeft size={14} />
                <span>{backLabel}</span>
              </Link>
            )}
            {breadcrumbs && breadcrumbs.length > 0 && (
              <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5">
                {breadcrumbs.map((bc, idx) => (
                  <React.Fragment key={bc.label}>
                    {idx > 0 && <span className="text-blue-200/60">›</span>}
                    {bc.to ? (
                      <Link to={bc.to} className="hover:text-white transition-colors">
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
          <div className={`space-y-1.5 ${centerTitle ? "max-w-2xl mx-auto" : "max-w-3xl"}`}>
            {successBadge && (
              <div className="w-14 h-14 rounded-full bg-[#22C55E] text-white flex items-center justify-center mx-auto mb-3 shadow-lg ring-4 ring-white/20">
                <Check size={28} strokeWidth={3} />
              </div>
            )}
            {eyebrow && <span className="eyebrow-label-dark block">{eyebrow}</span>}
            <h1 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-bold text-white drop-shadow-xs">
              {title}
            </h1>
            {subtitle && (
              <p className="text-xs sm:text-sm text-blue-100/95 leading-relaxed">{subtitle}</p>
            )}
          </div>
          {rightBadge && !centerTitle && <div className="shrink-0">{rightBadge}</div>}
        </div>

        {children && <div className="mt-6">{children}</div>}
      </div>
    </div>
  );
};
