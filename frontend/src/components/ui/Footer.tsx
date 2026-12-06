import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2 } from "lucide-react";

export const Footer: React.FC = () => {
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.includes("@")) return;
    setSubscribed(true);
    setNewsletterEmail("");
  };

  return (
    <footer className="relative overflow-hidden bg-[#081F3E] text-white pt-14 pb-12 border-t border-white/10 mt-16">
      <img
        src="/images/hero-mountains.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-bottom opacity-12 pointer-events-none select-none"
      />
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 pb-10 border-b border-white/10">
          {/* Brand Column with vertical rule on desktop matching 1.png-15.png */}
          <div className="lg:col-span-4 lg:border-r lg:border-white/15 lg:pr-8 space-y-4">
            <Link to="/" className="inline-flex items-center focus:outline-none">
              <img src="/logo-white.svg" alt="RideHub Home" className="h-9 w-auto" />
            </Link>
            <p className="text-xs text-slate-300 leading-relaxed max-w-xs">
              A premium travel and mobility platform for every kind of journey.
            </p>
            <div className="flex items-center gap-3 text-slate-200 pt-1">
              <a
                href="#instagram"
                onClick={(e) => e.preventDefault()}
                aria-label="RideHub on Instagram"
                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center transition-colors"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current stroke-2" aria-hidden="true">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
              </a>
              <a
                href="#youtube"
                onClick={(e) => e.preventDefault()}
                aria-label="RideHub on YouTube"
                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center transition-colors"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                  <path d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.95C17.93 4.75 12 4.75 12 4.75s-5.93 0-7.64.49A2.75 2.75 0 0 0 2.42 7.2 28.8 28.8 0 0 0 2 12a28.8 28.8 0 0 0 .42 4.81 2.75 2.75 0 0 0 1.94 1.95c1.71.49 7.64.49 7.64.49s5.93 0 7.64-.49a2.75 2.75 0 0 0 1.94-1.95A28.8 28.8 0 0 0 22 12a28.8 28.8 0 0 0-.42-4.81ZM10 15.11V8.89L15.4 12 10 15.11Z" />
                </svg>
              </a>
              <a
                href="#linkedin"
                onClick={(e) => e.preventDefault()}
                aria-label="RideHub on LinkedIn"
                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center transition-colors"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                  <path d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5C4.14 3.5 3.25 4.39 3.25 5.5C3.25 6.6 4.14 7.5 5.25 7.5C6.35 7.5 7.25 6.6 7.25 5.5C7.25 4.39 6.35 3.5 5.25 3.5ZM20.44 13.02C20.44 9.88 18.76 8.22 16.16 8.22C14.36 8.22 13.48 9.21 13.02 9.93V8.5H9.65C9.7 9.48 9.65 19.5 9.65 19.5H13.02V13.36C13.02 13.02 13.05 12.69 13.15 12.45C13.42 11.78 14.03 11.09 15.07 11.09C16.41 11.09 17.06 12.11 17.06 13.6V19.5H20.44V13.02Z" />
                </svg>
              </a>
              <a
                href="#x"
                onClick={(e) => e.preventDefault()}
                aria-label="RideHub on X"
                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center transition-colors font-bold text-xs"
              >
                𝕏
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2 text-xs space-y-3">
            <h3 className="font-heading font-bold text-white text-sm">Quick Links</h3>
            <ul className="space-y-2.5 text-slate-300">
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
                <Link to="/hubx" className="hover:text-white transition-colors">
                  For Partners
                </Link>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div className="lg:col-span-2 text-xs space-y-3">
            <h3 className="font-heading font-bold text-white text-sm">Support</h3>
            <ul className="space-y-2.5 text-slate-300">
              <li>
                <Link to="/explore" className="hover:text-white transition-colors">
                  Help Center
                </Link>
              </li>
              <li>
                <Link to="/hubx" className="hover:text-white transition-colors">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/verify" className="hover:text-white transition-colors">
                  FAQs
                </Link>
              </li>
              <li>
                <Link to="/rides" className="hover:text-white transition-colors">
                  Report an Issue
                </Link>
              </li>
            </ul>
          </div>

          {/* Company */}
          <div className="lg:col-span-2 text-xs space-y-3">
            <h3 className="font-heading font-bold text-white text-sm">Company</h3>
            <ul className="space-y-2.5 text-slate-300">
              <li>
                <Link to="/" className="hover:text-white transition-colors">
                  About RideHub
                </Link>
              </li>
              <li>
                <Link to="/hubx" className="hover:text-white transition-colors">
                  Careers
                </Link>
              </li>
              <li>
                <Link to="/verify" className="hover:text-white transition-colors">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link to="/verify" className="hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </div>

          {/* Stay in the loop newsletter */}
          <div className="lg:col-span-2 text-xs space-y-3">
            <h3 className="font-heading font-bold text-white text-sm">Stay in the loop</h3>
            <p className="text-slate-300 leading-relaxed">
              Get travel updates, offers and new features.
            </p>
            {subscribed ? (
              <div className="p-2.5 rounded-lg bg-[#22C55E]/20 border border-[#22C55E]/40 text-green-200 flex items-center gap-2 font-semibold">
                <CheckCircle2 size={15} className="shrink-0" />
                <span>Subscribed!</span>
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

        <div className="pt-6 text-xs text-slate-300">
          <p>© 2026 RideHub. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};
