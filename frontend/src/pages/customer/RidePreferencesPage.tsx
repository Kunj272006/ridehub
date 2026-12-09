import React, { useState, useEffect } from "react";
import { useApp } from "../../context/AppContext";
import { AccountHubLayout } from "../../components/common/AccountHubLayout";
import { useToast } from "../../components/ui/ToastProvider";
import { Car, Users, IndianRupee, ShieldCheck, Bell, Star } from "lucide-react";

interface RidePrefs {
  vehicleType: string;
  seats: string;
  priceRange: string;
  rideSafety: boolean;
  notifications: boolean;
  saveAsDefault: boolean;
}

const DEFAULT_PREFS: RidePrefs = {
  vehicleType: "bike",
  seats: "2",
  priceRange: "500-2000",
  rideSafety: true,
  notifications: true,
  saveAsDefault: true,
};

export const RidePreferencesPage: React.FC = () => {
  const { currentUser, setSearchState } = useApp();
  const { showToast } = useToast();
  const storageKey = currentUser ? `ridehub_preferences_${currentUser.id}` : null;

  const [prefs, setPrefs] = useState<RidePrefs>(() => {
    if (!storageKey) return DEFAULT_PREFS;
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<RidePrefs>) } : DEFAULT_PREFS;
    } catch {
      return DEFAULT_PREFS;
    }
  });

  useEffect(() => {
    if (!storageKey) {
      setPrefs(DEFAULT_PREFS);
      return;
    }
    try {
      const raw = localStorage.getItem(storageKey);
      setPrefs(raw ? { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<RidePrefs>) } : DEFAULT_PREFS);
    } catch {
      setPrefs(DEFAULT_PREFS);
    }
  }, [storageKey]);

  const updatePref = (next: Partial<RidePrefs>) => {
    const merged = { ...prefs, ...next };
    setPrefs(merged);
    if (storageKey) localStorage.setItem(storageKey, JSON.stringify(merged));
    if (merged.saveAsDefault && next.vehicleType) {
      setSearchState((s) => ({ ...s, vehicleType: next.vehicleType || "all" }));
    }
    showToast("Ride preference updated.", "success");
  };

  return (
    <AccountHubLayout
      title="Ride Preferences"
      accentWord="Preferences"
      subtitle="Customize your default vehicle category, safety checks, and alerts."
      backTo="/rides"
      backLabel="Back to My Rides"
    >
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-4">
        <h2 className="font-heading font-bold text-lg text-[#172B45] pb-2 border-b border-[#E2E8F0]">
          My Ride Preferences
        </h2>

        <div className="space-y-3">
          {/* Preferred Vehicle Type */}
          <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
                <Car size={18} />
              </div>
              <div>
                <p className="font-heading font-bold text-sm text-[#172B45]">
                  Preferred Vehicle Category
                </p>
                <p className="text-xs text-[#64748B]">Choose your default marketplace category.</p>
              </div>
            </div>
            <select
              value={prefs.vehicleType}
              onChange={(e) => updatePref({ vehicleType: e.target.value })}
              className="px-3.5 py-2 bg-white border border-[#E2E8F0] rounded-xl text-xs font-bold text-[#172B45]"
            >
              <option value="all">All Vehicles</option>
              <option value="scooty">Scooty</option>
              <option value="bike">Motorcycle / Bike</option>
              <option value="car">Car / SUV</option>
            </select>
          </div>

          {/* Seat Count */}
          <div className="p-4 rounded-2xl bg-[#F8FBFF] border border-[#D4E1F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#DBEAFE] text-[#2563EB] flex items-center justify-center shrink-0">
                <Users size={18} />
              </div>
              <div>
                <p className="font-heading font-bold text-sm text-[#172B45]">
                  Preferred Passenger / Seat Capacity
                </p>
                <p className="text-xs text-[#64748B]">Set usual passenger capacity.</p>
              </div>
            </div>
            <select
              value={prefs.seats}
              onChange={(e) => updatePref({ seats: e.target.value })}
              className="px-3.5 py-2 bg-white border border-[#D4E1F0] rounded-xl text-xs font-bold text-[#172B45]"
            >
              <option value="2">1–2 Riders (Two-Wheeler)</option>
              <option value="4">4 Passengers</option>
              <option value="5">5+ Passengers (SUV)</option>
            </select>
          </div>

          {/* Price Range */}
          <div className="p-4 rounded-2xl bg-[#F8FBFF] border border-[#D4E1F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#DBEAFE] text-[#2563EB] flex items-center justify-center shrink-0">
                <IndianRupee size={18} />
              </div>
              <div>
                <p className="font-heading font-bold text-sm text-[#172B45]">Daily Rate Budget</p>
                <p className="text-xs text-[#64748B]">Preferred daily rental ceiling.</p>
              </div>
            </div>
            <select
              value={prefs.priceRange}
              onChange={(e) => updatePref({ priceRange: e.target.value })}
              className="px-3.5 py-2 bg-white border border-[#D4E1F0] rounded-xl text-xs font-bold text-[#172B45]"
            >
              <option value="300-800">₹300 – ₹800 / day</option>
              <option value="500-2000">₹500 – ₹2,000 / day</option>
              <option value="1500-3500">₹1,500 – ₹3,500+ / day</option>
            </select>
          </div>

          {/* Toggle Rows */}
          {[
            {
              key: "rideSafety" as const,
              icon: ShieldCheck,
              iconColor: "bg-[#DBEAFE] text-[#2563EB]",
              title: "Pre-Ride Walkaround Safety Prompt",
              sub: "Prompt guided photo capture at every vehicle pickup.",
            },
            {
              key: "notifications" as const,
              icon: Bell,
              iconColor: "bg-[#DBEAFE] text-[#2563EB]",
              title: "Ride Countdown & Expiry Alerts",
              sub: "Notify ahead of scheduled return window.",
            },
            {
              key: "saveAsDefault" as const,
              icon: Star,
              iconColor: "bg-[#DBEAFE] text-[#2563EB]",
              title: "Apply Category as Search Default",
              sub: "Sync selected category automatically across Explore.",
            },
          ].map((row) => {
            const Icon = row.icon;
            const enabled = prefs[row.key];
            return (
              <div
                key={row.key}
                className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${row.iconColor}`}
                  >
                    <Icon size={18} />
                  </div>
                  <div>
                    <p className="font-heading font-bold text-sm text-[#172B45]">{row.title}</p>
                    <p className="text-xs text-[#64748B]">{row.sub}</p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() => updatePref({ [row.key]: !enabled })}
                  className={`w-12 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                    enabled ? "bg-[#2563EB]" : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                      enabled ? "translate-x-6" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </AccountHubLayout>
  );
};
