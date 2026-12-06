import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import {
  Bike,
  MapPin,
  Shield,
  Gift,
  Store,
  Menu,
  X,
  Sparkles,
  FileCheck2,
  Clock,
  LogOut,
  LogIn,
  ShieldCheck,
  Bell,
  Compass,
  Bookmark,
  CreditCard,
  SlidersHorizontal,
  ArrowRight,
  ChevronDown,
} from "lucide-react";

export const Navbar: React.FC = () => {
  const { currentUser, activeRole, bookings, logout } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const currentRoute = location.pathname;
  const isHeroRoute = currentRoute === "/";

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
  }, [currentRoute]);

  useEffect(() => {
    if (!mobileMenuOpen && !accountMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
        setAccountMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileMenuOpen, accountMenuOpen]);

  const activeRidesCount = bookings.filter((b) =>
    ["active", "confirmed", "pending_partner_acceptance"].includes(b.status)
  ).length;

  const navLinks =
    activeRole === "partner"
      ? [
          { label: "Overview", route: "/dashboard", icon: Store },
          { label: "Fleet", route: "/dashboard/vehicles", icon: Bike },
          { label: "Bookings", route: "/dashboard/bookings", icon: Clock },
          { label: "AI Pricing", route: "/dashboard/pricing", icon: Sparkles },
          { label: "Live Map", route: "/dashboard/fleet", icon: MapPin },
          { label: "HubX Plans", route: "/hubx", icon: Shield },
        ]
      : activeRole === "admin"
        ? [
            { label: "Admin Console", route: "/admin", icon: ShieldCheck },
            { label: "Rentals", route: "/rentals", icon: Compass },
            { label: "Explore Fleet", route: "/explore", icon: MapPin },
            { label: "For Partners", route: "/hubx", icon: Store },
          ]
        : [
            { label: "Discover", route: "/", icon: Compass },
            {
              label: "Rides",
              route: "/rides",
              icon: Clock,
              badge: currentUser && activeRidesCount > 0 ? `${activeRidesCount}` : undefined,
            },
            { label: "Rentals", route: "/rentals", icon: Bike },
            { label: "For Partners", route: "/hubx", icon: Store },
          ];

  const handleLogout = async () => {
    await logout();
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    navigate("/");
  };

  return (
    <header
      className={`${
        isHeroRoute
          ? isScrolled
            ? "fixed top-0 inset-x-0 bg-[#0F172A]/92 backdrop-blur-md border-b border-white/10 shadow-sm"
            : "fixed top-0 inset-x-0 bg-gradient-to-b from-[#0F172A]/65 via-[#0F172A]/25 to-transparent border-b border-white/10"
          : "sticky top-0 bg-[#0F172A]/92 backdrop-blur-md border-b border-white/10"
      } z-40 text-white transition-colors duration-200`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Logo */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/"
              className="flex items-center focus:outline-none bg-[#F8FBFF]/95 hover:bg-white rounded-xl px-2.5 py-1 shadow-xs transition-colors"
            >
              <img src="/logo-ridehub.png" alt="RideHub Home" className="h-9 w-auto object-contain" />
            </Link>
            {activeRole === "partner" && (
              <span className="hidden sm:inline-flex items-center bg-[#1A6BFF] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full tracking-wider uppercase whitespace-nowrap">
                HubX Partner
              </span>
            )}
            {activeRole === "admin" && (
              <span className="hidden sm:inline-flex items-center bg-[#22C55E] text-[#071830] text-[10px] font-bold px-2.5 py-0.5 rounded-full tracking-wider uppercase whitespace-nowrap">
                Admin
              </span>
            )}
          </div>

          {/* Center Desktop Navigation (>= 1024px) matching 1.png-15.png */}
          <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-5 min-w-0 h-full">
            {navLinks.map((link) => {
              const isActive =
                link.route === "/"
                  ? currentRoute === "/"
                  : link.route === "/rentals"
                    ? ["/rentals", "/explore", "/vehicle", "/book", "/shop"].some((p) =>
                        currentRoute.startsWith(p)
                      )
                    : link.route === "/rides"
                      ? ["/rides", "/saved-places", "/payment-methods", "/preferences"].some((p) =>
                          currentRoute.startsWith(p)
                        )
                      : link.route === "/dashboard"
                        ? currentRoute === "/dashboard"
                        : currentRoute.startsWith(link.route);
              return (
                <Link
                  key={link.route}
                  to={link.route}
                  className={`h-full px-1.5 text-sm font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap border-b-2 ${
                    isActive
                      ? "border-[#3B82F6] text-white font-semibold"
                      : "border-transparent text-slate-200/90 hover:text-white"
                  }`}
                >
                  <span>{link.label}</span>
                  {"badge" in link && link.badge && (
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                        link.badge === "Verified"
                          ? "bg-[#22C55E]/20 text-[#86EFAC]"
                          : "bg-[#1A6BFF] text-white"
                      }`}
                    >
                      {link.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Desktop Right Controls */}
          <div className="hidden lg:flex items-center gap-3 shrink-0">
            {currentUser ? (
              <div className="relative flex items-center gap-2.5">
                <Link
                  to={currentUser.docsStatus === "Not Uploaded" ? "/verify" : "/rides"}
                  aria-label="Notifications & Active Rides"
                  className="relative p-2 rounded-full text-slate-200 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <Bell size={18} />
                  {activeRidesCount > 0 && (
                    <span
                      aria-label={`${activeRidesCount} active bookings`}
                      className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#22C55E] ring-2 ring-[#0F172A]"
                    />
                  )}
                </Link>

                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((o) => !o)}
                  aria-expanded={accountMenuOpen}
                  aria-label="Open account menu"
                  className="flex items-center gap-1.5 p-1 pr-2 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 transition-colors cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-full bg-[#1A6BFF] text-white flex items-center justify-center text-xs font-bold shrink-0">
                    {currentUser.name.charAt(0).toUpperCase()}
                  </div>
                  <ChevronDown size={14} className="text-slate-200" />
                </button>

                {accountMenuOpen && (
                  <div className="absolute right-0 top-12 w-60 bg-white text-[#0A213F] rounded-2xl border border-[#E2E8F0] shadow-xl py-2 z-50">
                    <div className="px-4 py-2 border-b border-[#E2E8F0]">
                      <p className="text-xs font-bold truncate">{currentUser.name}</p>
                      <p className="text-[11px] text-[#64748B] truncate">{currentUser.email}</p>
                    </div>
                    {currentUser.role === "partner" && (
                      <Link
                        to="/dashboard"
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold hover:bg-[#F2F6FC]"
                      >
                        <Store size={14} className="text-[#1A6BFF]" /> Partner Control Desk
                      </Link>
                    )}
                    {currentUser.role === "admin" && (
                      <Link
                        to="/admin"
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold hover:bg-[#F2F6FC]"
                      >
                        <ShieldCheck size={14} className="text-[#1A6BFF]" /> Admin Console
                      </Link>
                    )}
                    <Link
                      to="/explore"
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold hover:bg-[#F2F6FC]"
                    >
                      <MapPin size={14} className="text-[#1A6BFF]" /> Explore Fleet
                    </Link>
                    <Link
                      to="/verify"
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold hover:bg-[#F2F6FC]"
                    >
                      <FileCheck2 size={14} className="text-[#1A6BFF]" /> Verify KYC
                    </Link>
                    <Link
                      to="/rides"
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold hover:bg-[#F2F6FC]"
                    >
                      <Clock size={14} className="text-[#1A6BFF]" /> My Rides & Countdown
                    </Link>
                    <Link
                      to="/saved-places"
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold hover:bg-[#F2F6FC]"
                    >
                      <Bookmark size={14} className="text-[#1A6BFF]" /> Saved Places
                    </Link>
                    <Link
                      to="/payment-methods"
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold hover:bg-[#F2F6FC]"
                    >
                      <CreditCard size={14} className="text-[#1A6BFF]" /> Payment Methods
                    </Link>
                    <Link
                      to="/preferences"
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold hover:bg-[#F2F6FC]"
                    >
                      <SlidersHorizontal size={14} className="text-[#1A6BFF]" /> Ride Preferences
                    </Link>
                    <Link
                      to="/rewards"
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold hover:bg-[#F2F6FC]"
                    >
                      <Gift size={14} className="text-[#16A34A]" /> Rewards ({currentUser.points} pts)
                    </Link>
                    <div className="mt-1 pt-1 border-t border-[#E2E8F0]">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full text-left flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#DC2626] hover:bg-red-50 cursor-pointer"
                      >
                        <LogOut size={14} /> Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link
                  to="/auth"
                  className="px-3.5 py-2 text-xs font-semibold text-slate-200 hover:text-white transition-colors whitespace-nowrap"
                >
                  Log in
                </Link>
                <Link
                  to="/auth"
                  className="px-4 py-2 text-xs font-bold text-white bg-[#1A6BFF] hover:bg-[#1557D6] rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5 shadow-sm"
                >
                  <span>Get Started</span>
                  <ArrowRight size={13} />
                </Link>
              </>
            )}
          </div>

          {/* Mobile & Tablet (< 1024px) Controls */}
          <div className="flex lg:hidden items-center gap-2">
            {!currentUser && (
              <Link
                to="/auth"
                className="px-3 py-1.5 text-xs font-bold text-white bg-[#1A6BFF] hover:bg-[#1557D6] rounded-full whitespace-nowrap"
              >
                Sign In
              </Link>
            )}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="p-2 rounded-lg border border-white/15 text-white hover:bg-white/10 cursor-pointer"
              aria-label="Toggle Navigation Menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </div>

      {/* Responsive Mobile & Tablet Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-white/10 bg-[#071830] px-4 pt-3 pb-6 space-y-3 shadow-xl">
          {currentUser ? (
            <div className="p-3 rounded-xl bg-white/10 border border-white/15 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-full bg-[#1A6BFF] text-white flex items-center justify-center font-bold text-sm shrink-0">
                  {currentUser.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">{currentUser.name}</p>
                  <p className="text-xs text-blue-200 truncate tabular-nums">
                    {currentUser.phone} · {currentUser.points} pts
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 bg-white/15 text-white rounded-full uppercase shrink-0">
                {currentUser.role}
              </span>
            </div>
          ) : (
            <Link
              to="/auth"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full py-2.5 px-4 bg-[#1A6BFF] hover:bg-[#1557D6] text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2"
            >
              <LogIn size={15} />
              <span>Sign In / Get Started</span>
            </Link>
          )}

          <div className="grid grid-cols-1 gap-1">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive =
                link.route === "/" ? currentRoute === "/" : currentRoute.startsWith(link.route);
              return (
                <Link
                  key={link.route}
                  to={link.route}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-3.5 py-2.5 rounded-xl text-sm font-medium flex items-center justify-between ${
                    isActive
                      ? "bg-[#1A6BFF] text-white font-semibold"
                      : "text-slate-200 hover:bg-white/10"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon size={16} />
                    <span>{link.label}</span>
                  </span>
                  {"badge" in link && link.badge && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white/20">
                      {link.badge}
                    </span>
                  )}
                </Link>
              );
            })}

            {currentUser && currentUser.role === "customer" && (
              <>
                <Link
                  to="/saved-places"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-200 hover:bg-white/10 flex items-center gap-2.5"
                >
                  <Bookmark size={16} /> <span>Saved Places</span>
                </Link>
                <Link
                  to="/payment-methods"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-200 hover:bg-white/10 flex items-center gap-2.5"
                >
                  <CreditCard size={16} /> <span>Payment Methods</span>
                </Link>
                <Link
                  to="/preferences"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-200 hover:bg-white/10 flex items-center gap-2.5"
                >
                  <SlidersHorizontal size={16} /> <span>Ride Preferences</span>
                </Link>
                <Link
                  to="/rewards"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-200 hover:bg-white/10 flex items-center gap-2.5"
                >
                  <Gift size={16} /> <span>Rewards ({currentUser.points} pts)</span>
                </Link>
              </>
            )}

            {currentUser && (
              <button
                type="button"
                onClick={handleLogout}
                className="mt-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-red-300 bg-red-500/15 hover:bg-red-500/25 flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut size={16} />
                <span>Sign Out Safely</span>
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
