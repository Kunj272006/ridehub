import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { useApp } from "../../context/AppContext";

export const Footer: React.FC = () => {
  const { currentUser } = useApp();
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.includes("@")) return;
    setSubscribed(true);
    setNewsletterEmail("");
  };

  return (
    <footer className="relative overflow-hidden bg-[#0A1F3D] text-white pt-14 pb-20 sm:pb-12 border-t border-white/10 mt-16">
      <img
        src="/images/hero-mountains.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-bottom opacity-10 pointer-events-none select-none"
      />
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8 pb-10 border-b border-white/10">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-4">
            <Link to="/" className="inline-flex items-center focus:outline-none">
              <img src="/logo-white.svg" alt="RideHub Home" className="h-9 w-auto" />
            </Link>
            <p className="text-xs text-slate-300 leading-relaxed max-w-xs">
              A premium travel and mobility platform for every kind of journey. Self-drive scooties, motorcycles, and cars with verified partner hubs.
            </p>
            <div className="flex items-center gap-3 text-xs text-slate-300 pt-1">
              <span className="px-2.5 py-1 rounded-md bg-white/10 border border-white/10 font-semibold">
                Goa
              </span>
              <span className="px-2.5 py-1 rounded-md bg-white/10 border border-white/10 font-semibold">
                Dehradun
              </span>
              <span className="px-2.5 py-1 rounded-md bg-white/10 border border-white/10 font-semibold">
                Bengaluru
              </span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="text-xs space-y-3">
            <h3 className="font-heading font-bold text-white text-sm">Quick Links</h3>
            <ul className="space-y-2 text-slate-300">
              <li>
                <Link to="/" className="hover:text-white transition-colors">
                  Discover
                </Link>
              </li>
              <li>
                <Link to="/rides" className="hover:text-white transition-colors">
                  Rides
                </Link>
              </li>
              <li>
                <Link to="/rentals" className="hover:text-white transition-colors">
                  Rentals
                </Link>
              </li>
              <li>
                <Link to="/explore" className="hover:text-white transition-colors">
                  Browse Vehicles
                </Link>
              </li>
              <li>
                <Link to="/hubx" className="hover:text-white transition-colors">
                  For Partners
                </Link>
              </li>
            </ul>
          </div>

          {/* Support & Account */}
          <div className="text-xs space-y-3">
            <h3 className="font-heading font-bold text-white text-sm">Support & Security</h3>
            <ul className="space-y-2 text-slate-300">
              <li>
                <Link to="/verify" className="hover:text-white transition-colors">
                  DigiLocker KYC Verification
                </Link>
              </li>
              <li>
                <Link to="/rewards" className="hover:text-white transition-colors">
                  Rewards & Hotel Vouchers
                </Link>
              </li>
              {currentUser?.role === "partner" || currentUser?.role === "admin" ? (
                <li>
                  <Link to="/dashboard" className="hover:text-white transition-colors">
                    Partner Control Desk
                  </Link>
                </li>
              ) : (
                <li>
                  <Link to="/auth" className="hover:text-white transition-colors">
                    Partner Sign In
                  </Link>
                </li>
              )}
              {currentUser?.role === "admin" && (
                <li>
                  <Link to="/admin" className="hover:text-white transition-colors">
                    Admin Operations Console
                  </Link>
                </li>
              )}
            </ul>
          </div>

          {/* Stay in the loop newsletter */}
          <div className="text-xs space-y-3">
            <h3 className="font-heading font-bold text-white text-sm">Stay in the loop</h3>
            <p className="text-slate-300 leading-relaxed">
              Get travel updates, seasonal fleet drops, and hub offers.
            </p>
            {subscribed ? (
              <div className="p-2.5 rounded-lg bg-[#22C55E]/20 border border-[#22C55E]/40 text-green-200 flex items-center gap-2 font-semibold">
                <CheckCircle2 size={15} className="shrink-0" />
                <span>Subscribed to RideHub travel updates.</span>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="flex items-center bg-white rounded-lg overflow-hidden p-1">
                <label htmlFor="footer-newsletter" className="sr-only">
                  Email address for updates
                </label>
                <input
                  id="footer-newsletter"
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="flex-1 min-w-0 px-2.5 py-1.5 text-xs text-[#0A213F] bg-transparent focus:outline-none placeholder:text-[#64748B]"
                />
                <button
                  type="submit"
                  aria-label="Subscribe to newsletter"
                  className="w-8 h-8 rounded-md bg-[#1A6BFF] hover:bg-[#1557D6] text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  <ArrowRight size={14} />
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <p>© 2026 RideHub. All rights reserved.</p>
          <p>Protected by server-enforced RBAC, Indian OTP verification & atomic conflict locks.</p>
        </div>
      </div>
    </footer>
  );
};
