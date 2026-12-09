import React, { useState, useEffect } from "react";
import { useApp } from "../../context/AppContext";
import { AccountHubLayout } from "../../components/common/AccountHubLayout";
import { isValidUpiVpa } from "../../utils/dateUtils";
import { useToast } from "../../components/ui/ToastProvider";
import { CreditCard, Smartphone, Landmark, Wallet, CheckCircle2, Trash2, Plus } from "lucide-react";

interface MaskedPaymentMethod {
  id: string;
  type: "upi" | "card" | "netbanking" | "wallet";
  title: string;
  subtitle: string;
  isDefault: boolean;
}

export const PaymentMethodsPage: React.FC = () => {
  const { currentUser } = useApp();
  const { showToast } = useToast();

  const storageKey = currentUser ? `ridehub_payment_methods_${currentUser.id}` : null;

  const initialDefault: MaskedPaymentMethod[] = [
    {
      id: "pm-upi-1",
      type: "upi",
      title: "Verified UPI Handle",
      subtitle: currentUser?.email ? `${currentUser.email.split("@")[0]}@okaxis` : "rider@okaxis",
      isDefault: true,
    },
  ];

  const [methods, setMethods] = useState<MaskedPaymentMethod[]>(() => {
    if (!storageKey) return [];
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? (JSON.parse(raw) as MaskedPaymentMethod[]) : initialDefault;
    } catch {
      return initialDefault;
    }
  });

  useEffect(() => {
    if (!storageKey) {
      setMethods([]);
      return;
    }
    try {
      const raw = localStorage.getItem(storageKey);
      setMethods(raw ? (JSON.parse(raw) as MaskedPaymentMethod[]) : initialDefault);
    } catch {
      setMethods(initialDefault);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  const [newUpiInput, setNewUpiInput] = useState("");
  const [selectedAddType, setSelectedAddType] = useState<MaskedPaymentMethod["type"]>("upi");

  const saveMethods = (next: MaskedPaymentMethod[]) => {
    setMethods(next);
    if (storageKey) localStorage.setItem(storageKey, JSON.stringify(next));
  };

  const handleAddUpi = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidUpiVpa(newUpiInput)) {
      showToast("Enter a valid UPI VPA handle like name@okhdfcbank.", "error");
      return;
    }
    const created: MaskedPaymentMethod = {
      id: `pm-${Date.now()}`,
      type: "upi",
      title: "UPI (VPA)",
      subtitle: newUpiInput.trim(),
      isDefault: methods.length === 0,
    };
    saveMethods([...methods, created]);
    setNewUpiInput("");
    showToast("Verified UPI handle added cleanly.", "success");
  };

  const handleSetDefault = (id: string) => {
    saveMethods(methods.map((m) => ({ ...m, isDefault: m.id === id })));
    showToast("Default payment preference updated.", "info");
  };

  const handleDelete = (id: string) => {
    saveMethods(methods.filter((m) => m.id !== id));
    showToast("Payment handle removed.", "info");
  };

  return (
    <AccountHubLayout
      title="Payment Methods"
      accentWord="Methods"
      subtitle="Manage saved UPI handles cleanly — RideHub never stores raw card numbers or CVVs."
      backTo="/rides"
      backLabel="Back to My Rides"
    >
      <div className="bg-white rounded-2xl border border-[#D4E1F0] p-6 shadow-[0_6px_22px_rgba(15,23,42,0.04)] space-y-6">
        <div className="space-y-3">
          <h2 className="font-heading font-bold text-lg text-[#172B45]">My Payment Methods</h2>
          <div className="space-y-3">
            {methods.map((m) => (
              <div
                key={m.id}
                className={`p-4 rounded-2xl border flex items-center justify-between gap-3 transition-colors ${
                  m.isDefault ? "bg-[#EAF2FC] border-[#2563EB]" : "bg-[#F8FBFF] border-[#D4E1F0]"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-white border border-[#E2E8F0] text-[#2563EB] flex items-center justify-center shrink-0">
                    {m.type === "upi" ? <Smartphone size={18} /> : <CreditCard size={18} />}
                  </div>
                  <div className="min-w-0">
                    <p className="font-heading font-bold text-sm text-[#172B45]">{m.title}</p>
                    <p className="text-xs text-[#64748B] font-mono truncate">{m.subtitle}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {m.isDefault ? (
                    <span className="px-2.5 py-1 rounded-full bg-white text-[#2563EB] border border-blue-200 text-[11px] font-bold flex items-center gap-1">
                      <CheckCircle2 size={12} /> Default
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSetDefault(m.id)}
                      className="px-3 py-1 bg-white hover:bg-slate-50 border border-[#E2E8F0] rounded-lg text-xs font-bold text-[#172B45] cursor-pointer"
                    >
                      Set Default
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(m.id)}
                    aria-label={`Remove ${m.subtitle}`}
                    className="p-2 rounded-lg bg-white hover:bg-red-50 border border-[#E2E8F0] text-[#DC2626] cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Add Payment Option Selector Tiles matching Screen 9 */}
        <div className="pt-4 border-t border-[#E2E8F0] space-y-4">
          <h3 className="font-heading font-bold text-base text-[#172B45]">
            Add New Payment Method
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { id: "upi" as const, title: "UPI Handle", sub: "GPay / PhonePe / Paytm", icon: Smartphone },
              { id: "card" as const, title: "Tokenized Card", sub: "Gateway Checkout", icon: CreditCard },
              { id: "netbanking" as const, title: "Net Banking", sub: "Major Indian Banks", icon: Landmark },
              { id: "wallet" as const, title: "Loyalty Points", sub: "RideHub Rewards", icon: Wallet },
            ].map((tile) => {
              const Icon = tile.icon;
              const selected = selectedAddType === tile.id;
              return (
                <button
                  key={tile.id}
                  type="button"
                  onClick={() => setSelectedAddType(tile.id)}
                  className={`p-3.5 rounded-2xl border text-center space-y-1.5 transition-colors cursor-pointer ${
                    selected
                      ? "bg-[#EAF2FC] border-[#2563EB]"
                      : "bg-white border-[#E2E8F0] hover:bg-[#F8FAFC]"
                  }`}
                >
                  <Icon size={20} className="mx-auto text-[#2563EB]" />
                  <p className="text-xs font-bold text-[#172B45]">{tile.title}</p>
                  <p className="text-[10px] text-[#64748B]">{tile.sub}</p>
                </button>
              );
            })}
          </div>

          {selectedAddType === "upi" ? (
            <form onSubmit={handleAddUpi} className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={newUpiInput}
                onChange={(e) => setNewUpiInput(e.target.value)}
                placeholder="Enter valid UPI VPA (e.g. aarav@okhdfcbank)"
                className="flex-1 px-3.5 py-2.5 border border-[#E2E8F0] rounded-xl text-xs font-mono"
              />
              <button
                type="submit"
                className="px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus size={14} /> Add UPI Handle
              </button>
            </form>
          ) : (
            <p className="text-xs text-[#64748B] bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 rounded-xl">
              To protect PCI compliance, raw cards and bank credentials are never saved on device; checkout authorizes directly via UPI or tokenized sandbox gateway during reservation Step 04.
            </p>
          )}
        </div>
      </div>
    </AccountHubLayout>
  );
};
