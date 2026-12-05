import React, { useState } from "react";
import { TrustScore } from "../../types";
import { ShieldCheck, Star, ThumbsUp, Wrench, Clock, MessageSquare, Info, CheckCircle2 } from "lucide-react";
import { Modal } from "../ui/Modal";

interface TrustScoreCardProps {
  trust: TrustScore;
  isHubX?: boolean;
  compact?: boolean;
}

export const TrustScoreCard: React.FC<TrustScoreCardProps> = ({ trust, isHubX = true, compact = false }) => {
  const [standardsOpen, setStandardsOpen] = useState(false);

  const categories = [
    { label: "Deposit & Claims Honesty", score: trust.honesty, icon: ThumbsUp, color: "bg-[#16A34A]" },
    { label: "Fleet Maintenance Condition", score: trust.condition, icon: Wrench, color: "bg-[#2563EB]" },
    { label: "Punctuality & Handover Time", score: trust.punctuality, icon: Clock, color: "bg-[#0F172A]" },
    { label: "Shop Communication", score: trust.communication, icon: MessageSquare, color: "bg-[#64748B]" },
  ];

  if (compact) {
    return (
      <div className="flex items-center gap-1.5 bg-green-50 text-[#16A34A] px-2.5 py-1 rounded-md border border-green-200">
        <ShieldCheck size={14} />
        <span className="font-bold text-xs tabular-nums">{trust.overall.toFixed(1)}/10</span>
        <span className="text-[10px] font-medium tabular-nums">({trust.reviewCount} reviews)</span>
      </div>
    );
  }

  return (
    <>
      <div className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-xs">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="font-heading font-bold text-base text-[#0F172A]">Community Trust Score</h4>
              {isHubX && (
                <span className="bg-[#0F172A] text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider">
                  HubX Verified
                </span>
              )}
            </div>
            <p className="text-xs text-[#64748B] mt-0.5">
              Aggregated from {trust.reviewCount} verified customer rentals
            </p>
          </div>

          <div className="text-right shrink-0">
            <div className="flex items-baseline gap-1 justify-end">
              <span className="font-heading font-extrabold text-3xl text-[#16A34A] tabular-nums">
                {trust.overall > 0 ? trust.overall.toFixed(1) : "—"}
              </span>
              <span className="text-sm font-semibold text-[#64748B]">/10</span>
            </div>
            <div className="flex items-center gap-0.5 text-amber-500 justify-end" aria-hidden="true">
              {[...Array(5)].map((_, i) => (
                <Star key={i} size={12} className="fill-amber-400" />
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
          {categories.map((cat) => {
            const Icon = cat.icon;
            const percentage = Math.max(0, Math.min(100, (cat.score / 10) * 100));
            return (
              <div key={cat.label} className="bg-[#F8FAFC] p-3 rounded-xl border border-[#E2E8F0]">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <div className="flex items-center gap-1.5 text-[#0F172A] font-medium">
                    <Icon size={13} className="text-[#64748B]" />
                    <span>{cat.label}</span>
                  </div>
                  <span className="font-bold text-[#0F172A] tabular-nums">{cat.score.toFixed(1)}</span>
                </div>
                <div className="w-full h-1.5 bg-[#E2E8F0] rounded-full overflow-hidden">
                  <div className={`h-full ${cat.color} rounded-full`} style={{ width: `${percentage}%` }} />
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B]">
          <span className="flex items-center gap-1">
            <Info size={12} /> Escrow-protected deposit return & pre-trip photo baseline
          </span>
          <button
            type="button"
            onClick={() => setStandardsOpen(true)}
            className="font-semibold text-[#2563EB] hover:text-[#1D4ED8] hover:underline cursor-pointer"
          >
            Inspection Standards
          </button>
        </div>
      </div>

      <Modal
        isOpen={standardsOpen}
        onClose={() => setStandardsOpen(false)}
        title="RideHub Inspection & Trust Standards"
        subtitle="How every partner garage and vehicle is audited before listing"
      >
        <div className="space-y-4 text-xs text-[#64748B] leading-relaxed">
          <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
            <h4 className="font-heading font-bold text-sm text-[#0F172A] flex items-center gap-1.5">
              <CheckCircle2 size={15} className="text-[#16A34A]" /> 4-Pillar Trust Audit
            </h4>
            <ul className="space-y-1.5 list-disc pl-4">
              <li><strong>Deposit & Claims Honesty:</strong> Security deposits are held in escrow and cannot be deducted without timestamped pickup/return evidence and customer review.</li>
              <li><strong>Fleet Maintenance Condition:</strong> Tyre tread, brakes, lights, and fluid service logs are verified before onboarding.</li>
              <li><strong>Punctuality:</strong> Measures on-time vehicle readiness at garage pickup and doorstep delivery windows.</li>
              <li><strong>Zero Physical ID Confiscation:</strong> Partners verify digital KYC passes and never retain physical Aadhaar or Passport cards.</li>
            </ul>
          </div>
          <button
            type="button"
            onClick={() => setStandardsOpen(false)}
            className="w-full py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold rounded-lg cursor-pointer"
          >
            Got It
          </button>
        </div>
      </Modal>
    </>
  );
};
