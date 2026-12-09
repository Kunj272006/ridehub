import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { apiRequest } from "../../api/client";
import { Shop, SubscriptionPlanName } from "../../types";
import { formatINR } from "../../utils/formatters";
import { useToast } from "../../components/ui/ToastProvider";
import {
  Check,
  Store,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  ArrowRight,
  Lock,
  Loader2,
  CheckCircle2,
} from "lucide-react";

const PLANS: Array<{
  name: SubscriptionPlanName;
  price: number;
  billingCycle: string;
  discountBadge?: string;
  description: string;
  features: string[];
}> = [
  {
    name: "Monthly",
    price: 499,
    billingCycle: "per month after 30-day trial",
    description: "Essential SaaS desk for single-hub self-drive fleets.",
    features: [
      "Up to 25 active vehicles in Marketplace",
      "Digital walkaround & deposit protection",
      "Real-time booking conflict prevention",
      "Live fleet telemetry & immobilization support",
    ],
  },
  {
    name: "6 months",
    price: 2499,
    billingCycle: "every 6 months (₹417/mo)",
    discountBadge: "Save 17%",
    description: "Ideal for multi-bike seasonal hubs in Goa & Bengaluru.",
    features: [
      "Unlimited vehicles across city hubs",
      "Gemini AI pricing & review intelligence",
      "Verified HubX Trust Badge priority placement",
      "Priority escrow dispute mediation",
    ],
  },
  {
    name: "Yearly",
    price: 4499,
    billingCycle: "per year (₹375/mo)",
    discountBadge: "Best Value • Save 25%",
    description: "Complete fleet operating system for multi-city operators.",
    features: [
      "Everything in 6-Month Growth Plan",
      "Multi-branch revenue & utilization analytics",
      "Dedicated onboarding & KYC verification desk",
      "Zero commission fee on repeat partner customers",
    ],
  },
];

export const HubXLandingPage: React.FC = () => {
  const { currentUser } = useApp();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const isPartner = currentUser?.role === "partner" || currentUser?.role === "admin";

  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlanName>("6 months");
  const [showApplyForm, setShowApplyForm] = useState(false);
  const [shopName, setShopName] = useState("");
  const [city, setCity] = useState("Goa");
  const [area, setArea] = useState("");
  const [address, setAddress] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedShop, setSubmittedShop] = useState<Shop | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handlePlanSelect = async (planName: SubscriptionPlanName) => {
    setSelectedPlan(planName);
    setErrorMsg(null);

    if (isPartner) {
      setSubmitting(true);
      try {
        await apiRequest<{ shop: Shop }>("/api/partner/subscription", {
          method: "POST",
          body: JSON.stringify({ planName }),
        });
        showToast(`Subscription updated to HubX ${planName} plan.`, "success");
        navigate("/dashboard");
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Unable to update subscription plan.";
        setErrorMsg(msg);
        showToast(msg, "error");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!currentUser) {
      navigate(`/auth?redirect=${encodeURIComponent("/hubx")}`);
      return;
    }

    setShowApplyForm(true);
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      navigate(`/auth?redirect=${encodeURIComponent("/hubx")}`);
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await apiRequest<{ shop: Shop; message: string }>("/api/partner/apply", {
        method: "POST",
        body: JSON.stringify({
          shopName: shopName.trim(),
          city,
          area: area.trim(),
          address: address.trim(),
          planName: selectedPlan,
        }),
      });
      setSubmittedShop(res.shop);
      showToast(res.message, "success");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to submit partner application.";
      setErrorMsg(msg);
      showToast(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      {/* Hero Banner */}
      <section className="relative bg-[#0F172A] text-white rounded-3xl p-8 sm:p-12 overflow-hidden shadow-[0_18px_46px_rgba(15,23,42,0.14)]">
        <img
          src="/images/hero-himalayan-rider.jpg"
          alt="Motorcyclist riding across scenic Himalayan pass"
          className="absolute inset-0 w-full h-full object-cover object-right opacity-55 pointer-events-none select-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(95deg, rgba(15,23,42,0.92) 0%, rgba(15,23,42,0.74) 55%, rgba(15,23,42,0.28) 100%)",
          }}
        />
        <div className="max-w-3xl space-y-5 relative z-10">
          <div className="inline-flex items-center gap-2 bg-white/10 border border-white/15 px-3 py-1 rounded-full text-xs font-semibold text-blue-200">
            <Store size={14} /> HubX Partner Operating System
          </div>
          <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight">
            Manage Your Rental Fleet With Zero Double-Bookings & Escrow Deposit Protection
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
            Replace WhatsApp spreadsheets and lost deposits with server-enforced conflict locks, Aadhaar-verified renters, AI-assisted dynamic pricing, and 30-day risk-free onboarding.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {isPartner ? (
              <button
                type="button"
                onClick={() => navigate("/dashboard")}
                className="px-6 py-3 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-bold rounded-xl transition-colors flex items-center gap-2 cursor-pointer"
              >
                <span>Open Partner Control Desk</span>
                <ArrowRight size={16} />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (!currentUser) {
                    navigate(`/auth?redirect=${encodeURIComponent("/hubx")}`);
                  } else {
                    setShowApplyForm(true);
                  }
                }}
                className="px-6 py-3 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-bold rounded-xl transition-colors flex items-center gap-2 cursor-pointer"
              >
                <span>{currentUser ? "Apply for Verified HubX Account" : "Sign In to Apply as Partner"}</span>
                <ArrowRight size={16} />
              </button>
            )}

            <span className="inline-flex items-center gap-1.5 text-xs text-slate-200 px-3 py-2">
              <Lock size={14} className="text-[#93C5FD]" /> Partner portals require role approval
            </span>
          </div>
        </div>
      </section>

      {/* Value Pillars */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-[#E2E8F0] shadow-xs space-y-2">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center">
            <ShieldCheck size={20} />
          </div>
          <h2 className="font-heading font-bold text-base text-[#0F172A]">Strict KYC & Conflict Locks</h2>
          <p className="text-xs text-[#64748B] leading-relaxed">
            Renters present verified Driving Licence credentials and atomic schedule checks block overlapping rentals automatically.
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-[#E2E8F0] shadow-xs space-y-2">
          <div className="w-10 h-10 rounded-xl bg-[#EAF2FC] text-[#2563EB] flex items-center justify-center">
            <TrendingUp size={20} />
          </div>
          <h2 className="font-heading font-bold text-base text-[#172B45]">Live Revenue & Fleet Control</h2>
          <p className="text-xs text-[#64748B] leading-relaxed">
            Accept pickup handovers, adjust maintenance blocks, inspect vehicle condition trails, and monitor fleet telemetry per branch.
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-[#E2E8F0] shadow-xs space-y-2">
          <div className="w-10 h-10 rounded-xl bg-[#F0F6FF] text-[#172B45] flex items-center justify-center">
            <Sparkles size={20} />
          </div>
          <h2 className="font-heading font-bold text-base text-[#172B45]">Gemini AI Fleet Intelligence</h2>
          <p className="text-xs text-[#64748B] leading-relaxed">
            Real-time rate suggestions and customer sentiment summaries grounded strictly in your actual garage inventory.
          </p>
        </div>
      </section>

      {/* Plans Section */}
      <section className="space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#0F172A]">
            Transparent Partner Plans
          </h2>
          <p className="text-sm text-[#64748B]">
            Every approved HubX garage starts with a full 30-day free trial before billing begins.
          </p>
        </div>

        {errorMsg && (
          <div className="max-w-xl mx-auto p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-[#DC2626] text-center font-medium">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PLANS.map((plan) => {
            const isSelected = selectedPlan === plan.name;
            return (
              <div
                key={plan.name}
                className={`bg-white rounded-2xl p-6 border flex flex-col justify-between transition-shadow ${
                  isSelected
                    ? "border-[#2563EB] ring-2 ring-[#2563EB]/20 shadow-md"
                    : "border-[#E2E8F0] shadow-xs"
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-heading font-bold text-lg text-[#0F172A]">{plan.name}</h3>
                    {plan.discountBadge && (
                      <span className="text-[11px] font-bold bg-blue-50 text-[#2563EB] px-2.5 py-0.5 rounded-full">
                        {plan.discountBadge}
                      </span>
                    )}
                  </div>

                  <div>
                    <p className="font-mono text-3xl font-bold text-[#0F172A]">{formatINR(plan.price)}</p>
                    <p className="text-xs text-[#64748B] mt-0.5">{plan.billingCycle}</p>
                  </div>

                  <p className="text-xs text-[#64748B] leading-relaxed">{plan.description}</p>

                  <ul className="space-y-2.5 pt-2 border-t border-[#E2E8F0]">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2 text-xs text-[#172B45]">
                        <Check size={14} className="text-[#2563EB] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handlePlanSelect(plan.name)}
                  className={`mt-6 w-full py-3 rounded-xl text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                    isSelected
                      ? "bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
                      : "bg-[#F8FAFC] hover:bg-slate-100 text-[#0F172A] border border-[#E2E8F0]"
                  }`}
                >
                  {submitting && isSelected ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : null}
                  <span>{isPartner ? `Switch to ${plan.name}` : `Apply with ${plan.name}`}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Partner Onboarding Application Form (authenticated non-partners) */}
      {(showApplyForm || submittedShop) && !isPartner && (
        <section className="max-w-2xl mx-auto bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-8 shadow-sm">
          {submittedShop ? (
            <div className="text-center space-y-4 py-4">
              <CheckCircle2 size={44} className="text-[#16A34A] mx-auto" />
              <h3 className="font-heading font-bold text-xl text-[#0F172A]">
                Partner Application Submitted
              </h3>
              <p className="text-sm text-[#64748B] leading-relaxed">
                <strong>{submittedShop.name}</strong> ({submittedShop.area}, {submittedShop.city}) is queued for Admin verification under the <strong>{selectedPlan}</strong> plan. Partner portal access is granted once an Administrator approves your garage KYC.
              </p>
              <button
                type="button"
                onClick={() => navigate("/")}
                className="px-5 py-2.5 bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-bold rounded-lg cursor-pointer"
              >
                Back to Marketplace
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmitApplication} className="space-y-4">
              <div>
                <h3 className="font-heading font-bold text-lg text-[#0F172A]">
                  Apply as a Verified HubX Partner ({selectedPlan})
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Applications are vetted by RideHub operations before activating fleet controls.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-1">
                    Garage / Business Name *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    placeholder="e.g. Coastal Motors Calangute"
                    className="w-full px-3 py-2.5 border border-[#E2E8F0] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-1">City Hub *</label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2.5 border border-[#E2E8F0] rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  >
                    <option value="Goa">Goa</option>
                    <option value="Bengaluru">Bengaluru</option>
                    <option value="Dehradun">Dehradun</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-1">Locality / Area *</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    placeholder="e.g. Calangute"
                    className="w-full px-3 py-2.5 border border-[#E2E8F0] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-1">Street Address *</label>
                  <input
                    type="text"
                    required
                    minLength={6}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Shop 12, Beach Road"
                    className="w-full px-3 py-2.5 border border-[#E2E8F0] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowApplyForm(false)}
                  className="px-4 py-2.5 border border-[#E2E8F0] text-xs font-bold text-[#64748B] rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:bg-slate-300 text-white text-xs font-bold rounded-lg flex items-center gap-2 cursor-pointer"
                >
                  {submitting && <Loader2 size={14} className="animate-spin" />}
                  <span>Submit Partner Application</span>
                </button>
              </div>
            </form>
          )}
        </section>
      )}
    </div>
  );
};
