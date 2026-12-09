import React, { useState } from "react";
import { useApp } from "../../context/AppContext";
import { formatINR, formatDate } from "../../utils/formatters";
import { EmptyState } from "../../components/ui/StateBlocks";
import { AccountHubLayout } from "../../components/common/AccountHubLayout";
import { useToast } from "../../components/ui/ToastProvider";
import { Coins, Hotel, Sparkles, Copy, Check, Tag } from "lucide-react";

export const RewardsPage: React.FC = () => {
  const { currentUser, coupons, redeemCoupon } = useApp();
  const { showToast } = useToast();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!currentUser) return null;

  const handleCopyCode = async (couponId: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(couponId);
      showToast(`Copied voucher code ${code}`, "success");
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      showToast("Copy failed. Please copy the code manually.", "error");
    }
  };

  return (
    <AccountHubLayout
      title="Rewards & Partner Hotel Perks"
      accentWord="Perks"
      subtitle={`Scoped to ${currentUser.name} (${currentUser.phone}). Earn 1 point per ₹10 spent at HubX certified garages.`}
      backTo="/rides"
      backLabel="Back to My Rides"
    >
      <div className="space-y-6">

      <div className="bg-[#0F172A] rounded-2xl p-6 sm:p-8 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center text-[#60A5FA]">
            <Coins size={26} />
          </div>
          <div>
            <span className="text-xs text-slate-300 font-semibold uppercase tracking-wider block">
              RideHub Points Balance
            </span>
            <div className="font-heading font-extrabold text-3xl sm:text-4xl text-white tabular-nums flex items-baseline gap-2">
              <span>{currentUser.points}</span>
              <span className="text-[11px] font-bold bg-[#2563EB] text-white px-2 py-0.5 rounded uppercase">
                PTS ACTIVE
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-1 tabular-nums">
              Worth up to {formatINR(currentUser.points)} off future rentals (20% cap per booking).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 bg-slate-900 p-3.5 rounded-xl border border-slate-800 text-xs">
          <Sparkles className="text-[#60A5FA] shrink-0" size={18} />
          <div>
            <strong className="block text-white font-semibold">Earn & Redeem</strong>
            <span className="text-slate-300">1 pt per ₹10 rental · +150 pts on KYC verification</span>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Hotel className="text-[#2563EB]" size={18} />
            <h2 className="font-heading font-bold text-lg text-[#0F172A]">Unlocked Hotel Vouchers</h2>
          </div>
          <span className="text-xs font-semibold text-[#64748B] tabular-nums">
            {coupons.filter((c) => c.status === "active").length} Active
          </span>
        </div>

        {coupons.length === 0 ? (
          <EmptyState
            variant="scenic"
            scenicImage="/images/empty-road-scenic.jpg"
            icon={<Hotel size={22} />}
            title="No Hotel Vouchers Unlocked Yet"
            description="Complete a verified rental with any HubX partner garage to unlock partner hotel stay vouchers."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {coupons.map((coupon) => {
              const isUsed = coupon.status === "used";
              return (
                <div
                  key={coupon.id}
                  className={`bg-white rounded-2xl p-5 border border-[#E2E8F0] flex flex-col justify-between ${
                    isUsed ? "opacity-60 bg-[#F8FAFC]" : "shadow-xs"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#64748B] uppercase tracking-wider flex items-center gap-1">
                        <Tag size={12} className="text-[#2563EB]" /> Hotel Partner
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          isUsed ? "bg-slate-100 text-[#64748B]" : "bg-green-50 text-[#16A34A]"
                        }`}
                      >
                        {isUsed ? "REDEEMED" : "ACTIVE"}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-heading font-bold text-base text-[#0F172A]">{coupon.hotel}</h3>
                      <p className="text-xs font-bold text-[#2563EB] mt-1">{coupon.discountText}</p>
                      <p className="text-[11px] text-[#64748B] mt-0.5 tabular-nums">
                        Min. booking value: {formatINR(coupon.minBookingValue)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-[#E2E8F0] space-y-2">
                    <div className="flex items-center justify-between bg-[#F8FAFC] p-2.5 rounded-lg border border-[#E2E8F0]">
                      <code className="text-xs font-bold text-[#0F172A] font-mono">{coupon.code}</code>
                      <button
                        type="button"
                        onClick={() => void handleCopyCode(coupon.id, coupon.code)}
                        className="text-xs font-bold text-[#2563EB] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        {copiedId === coupon.id ? <Check size={14} className="text-[#16A34A]" /> : <Copy size={14} />}
                        <span>{copiedId === coupon.id ? "Copied" : "Copy"}</span>
                      </button>
                    </div>

                    <div className="flex justify-between items-center text-[11px] text-[#64748B]">
                      <span className="tabular-nums">Expires {formatDate(coupon.expiresAt)}</span>
                      {!isUsed && (
                        <button
                          type="button"
                          onClick={() => void redeemCoupon(coupon.id)}
                          className="text-[#0F172A] hover:underline font-semibold cursor-pointer"
                        >
                          Mark Used
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      </div>
    </AccountHubLayout>
  );
};
