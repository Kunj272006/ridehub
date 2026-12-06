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
} from "lucide-react";

interface AccountHubLayoutProps {
  title: string;
  subtitle: string;
  backTo?: string;
  backLabel?: string;
  rightBadge?: React.ReactNode;
  children: React.ReactNode;
}

export const AccountHubLayout: React.FC<AccountHubLayoutProps> = ({
  title,
  subtitle,
  backTo,
  backLabel,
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
    <div className="pb-16 space-y-6">
      <PageBanner
        title={title}
        subtitle={subtitle}
        backTo={backTo}
        backLabel={backLabel}
        rightBadge={rightBadge}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Account Navigation Sidebar matching Screens 7-10 */}
          <aside className="lg:col-span-3 bg-white rounded-2xl border border-[#E2E8F0] p-3 shadow-xs space-y-1 lg:sticky lg:top-20">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-between transition-colors ${
                    isActive
                      ? "bg-[#DBEAFE]/75 text-[#2563EB] font-bold"
                      : "text-[#172B45] hover:bg-[#F0F6FF]"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon size={16} className={isActive ? "text-[#2563EB]" : "text-[#64748B]"} />
                    <span>{item.label}</span>
                  </span>
                  {item.badge && (
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full tabular-nums ${
                        isActive
                          ? "bg-[#2563EB] text-white"
                          : "bg-[#EAF2FC] text-[#172B45] border border-[#D4E1F0]"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </aside>

          <div className="lg:col-span-9 min-w-0">{children}</div>
        </div>
      </div>
    </div>
  );
};
