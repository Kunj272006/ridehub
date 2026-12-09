import React from "react";
import { Link, useLocation } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { PageBanner } from "./PageBanner";
import {
  Car,
  Bookmark,
  CreditCard,
  SlidersHorizontal,
  Gift,
  FileCheck2,
  ChevronRight,
} from "lucide-react";

interface AccountHubLayoutProps {
  title: string;
  accentWord?: string;
  subtitle: string;
  backTo?: string;
  backLabel?: string;
  breadcrumbs?: Array<{ label: string; to?: string }>;
  rightBadge?: React.ReactNode;
  children: React.ReactNode;
}

export const AccountHubLayout: React.FC<AccountHubLayoutProps> = ({
  title,
  accentWord,
  subtitle,
  backTo,
  backLabel,
  breadcrumbs,
  rightBadge,
  children,
}) => {
  const { currentUser, bookings } = useApp();
  const location = useLocation();
  const ongoingCount = bookings.filter((b) =>
    ["active", "confirmed", "pending_partner_acceptance"].includes(b.status)
  ).length;

  const navItems = [
    {
      to: "/rides",
      label: "My Rides",
      icon: Car,
      badge: ongoingCount > 0 ? String(ongoingCount) : undefined,
    },
    { to: "/saved-places", label: "Saved Places", icon: Bookmark },
    { to: "/payment-methods", label: "Payment Methods", icon: CreditCard },
    { to: "/preferences", label: "Ride Preferences", icon: SlidersHorizontal },
    {
      to: "/rewards",
      label: "Rewards & Vouchers",
      icon: Gift,
      badge: currentUser ? `${currentUser.points}` : undefined,
    },
    {
      to: "/verify",
      label: "Verify KYC",
      icon: FileCheck2,
      badge: currentUser?.docsStatus === "Verified" ? "✓" : undefined,
    },
  ];

  return (
    <div className="pb-16">
      <PageBanner
        eyebrow="Customer Account Hub"
        title={title}
        accentWord={accentWord}
        subtitle={subtitle}
        backTo={backTo}
        backLabel={backLabel}
        breadcrumbs={breadcrumbs}
        rightBadge={rightBadge}
      />

      <div className="-mt-8 sm:-mt-10 relative z-20 max-w-[1440px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Elevated Left Account Navigation Card with Subtle Mountain Silhouette Footer */}
          <aside className="lg:col-span-3 bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_14px_40px_rgba(15,23,42,0.08)] overflow-hidden relative flex flex-col">
            {currentUser && (
              <Link
                to="/verify"
                className="p-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3 hover:bg-[#F8FAFC] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#2563EB] text-white font-heading font-bold text-sm flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(37,99,235,0.28)]">
                    {currentUser.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#172B45] truncate capitalize">
                      {currentUser.name}
                    </p>
                    <p className="text-[11px] text-[#52677F] truncate tabular-nums">
                      {currentUser.phone}
                    </p>
                  </div>
                </div>
                <ChevronRight size={16} className="text-[#64748B] shrink-0" />
              </Link>
            )}

            <nav aria-label="Account sections" className="p-3 space-y-1 relative z-10">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-between transition-all ${
                      isActive
                        ? "bg-[#2563EB] text-white font-bold shadow-[0_8px_18px_rgba(37,99,235,0.28)]"
                        : "text-[#172B45] hover:bg-[#F0F6FF]"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon size={16} className={isActive ? "text-white" : "text-[#172B45]"} />
                      <span>{item.label}</span>
                    </span>
                    {item.badge && (
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full tabular-nums ${
                          isActive
                            ? "bg-white/20 text-white"
                            : "bg-[#DBEAFE] text-[#1D4ED8]"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Subtle Icy Mountain Silhouette Accent matching Reference Screen */}
            <div className="mt-auto h-14 w-full relative pointer-events-none select-none overflow-hidden" aria-hidden="true">
              <svg
                viewBox="0 0 300 60"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full"
              >
                <path
                  d="M0 55 L58 22 L108 42 L174 14 L236 38 L300 18 L300 60 L0 60 Z"
                  fill="#EFF6FF"
                />
                <path
                  d="M0 58 L82 32 L138 48 L215 24 L270 44 L300 34 L300 60 L0 60 Z"
                  fill="#DBEAFE"
                  opacity="0.55"
                />
              </svg>
            </div>
          </aside>

          <div key={location.pathname} className="lg:col-span-9 min-w-0 animate-hero-fade">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};
