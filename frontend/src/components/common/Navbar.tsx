import React, { useState, useEffect, useLayoutEffect, useRef } from "react";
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
  const navRef = useRef<HTMLElement | null>(null);
  const linkRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const indicatorRef = useRef<HTMLSpanElement | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

  const currentRoute = location.pathname;
  const isHeroRoute = [
    "/",
    "/rentals",
    "/explore",
    "/vehicle",
    "/book",
    "/rides",
    "/my-rides",
    "/saved-places",
    "/payment-methods",
    "/preferences",
    "/rewards",
    "/verify",
    "/hubx",
    "/dashboard",
    "/admin",
    "/shop",
  ].some((p) => (p === "/" ? currentRoute === "/" : currentRoute.startsWith(p)));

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

  const isDesktopLinkActive = (route: string) => {
    if (route === "/") return currentRoute === "/";
    if (route === "/rentals") {
      return ["/rentals", "/explore", "/vehicle", "/book", "/shop"].some((p) =>
        currentRoute.startsWith(p)
      );
    }
    if (route === "/rides") {
      return ["/rides", "/saved-places", "/payment-methods", "/preferences", "/rewards", "/verify"].some((p) =>
        currentRoute.startsWith(p)
      );
    }
    if (route === "/dashboard") return currentRoute === "/dashboard";
    return currentRoute.startsWith(route);
  };

  const activeLinkIdx = navLinks.findIndex((link) => isDesktopLinkActive(link.route));

  // Position and glide the active nav underline via GPU transform without triggering React re-renders
  useLayoutEffect(() => {
    const syncIndicator = () => {
      const bar = indicatorRef.current;
      const el = activeLinkIdx >= 0 ? linkRefs.current[activeLinkIdx] : null;
      if (!bar) return;
      if (!el) {
        bar.style.opacity = "0";
        return;
      }
      bar.style.opacity = "1";
      bar.style.width = `${el.offsetWidth}px`;
      bar.style.transform = `translate3d(${el.offsetLeft}px, 0, 0)`;
    };

    syncIndicator();
    window.addEventListener("resize", syncIndicator);
    return () => window.removeEventListener("resize", syncIndicator);
  }, [activeLinkIdx, currentRoute, activeRole, currentUser]);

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
          ? "fixed top-0 inset-x-0 text-white"
          : "sticky top-0 bg-white/95 backdrop-blur-md border-b border-[#E2E8F0] shadow-[0_2px_12px_rgba(15,23,42,0.04)] text-[#172B45]"
      } z-40`}
    >
      {/* Pre-composited glass layer on hero routes: fades via GPU opacity instead of toggling backdrop-blur (eliminates scroll stutter) */}
      {isHeroRoute && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 -z-10 bg-[#0F172A]/45 backdrop-blur-md border-b border-white/20 shadow-[0_4px_24px_rgba(15,23,42,0.12)] transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[opacity] ${
            isScrolled ? "opacity-100" : "opacity-0"
          }`}
        />
      )}
      <div className="w-full max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-6">
        <div className="flex items-center justify-between lg:grid lg:grid-cols-[1fr_auto_1fr] lg:items-center h-16 gap-3">
          {/* Logo */}
          <div className="flex items-center gap-3 shrink-0 lg:justify-self-start">
            <Link to="/" className="flex items-center focus:outline-none">
              <img
                src={isHeroRoute ? "/logo-ridehub.png" : "/logo-ridehub-dark.png"}
                alt="RideHub Home"
                className="h-11 w-auto object-contain"
              />
            </Link>
            {activeRole === "partner" && (
              <span
                className={`hidden sm:inline-flex items-center text-[10px] font-bold px-2.5 py-0.5 rounded-full tracking-wider uppercase whitespace-nowrap ${
                  isHeroRoute
                    ? "bg-[#2563EB] text-white"
                    : "bg-[#DBEAFE] text-[#1D4ED8] border border-[#BFDBFE]"
                }`}
              >
                HubX Partner
              </span>
            )}
            {activeRole === "admin" && (
              <span
                className={`hidden sm:inline-flex items-center text-[10px] font-bold px-2.5 py-0.5 rounded-full tracking-wider uppercase whitespace-nowrap ${
                  isHeroRoute
                    ? "bg-[#16A34A] text-white"
                    : "bg-emerald-50 text-[#16A34A] border border-emerald-200"
                }`}
              >
                Admin
              </span>
            )}
          </div>

          {/* Center Desktop Navigation (>= 1024px) */}
          <nav
            ref={navRef}
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center justify-self-center gap-5 min-w-0 h-full relative"
          >
            {navLinks.map((link, idx) => {
              const isActive = idx === activeLinkIdx;
              return (
                <Link
                  key={link.route}
                  ref={(el) => {
                    linkRefs.current[idx] = el;
                  }}
                  to={link.route}
                  className={`h-full px-1.5 text-sm font-medium transition-colors duration-200 flex items-center gap-1.5 whitespace-nowrap ${
                    isHeroRoute
                      ? isActive
                        ? "text-white"
                        : "text-slate-200/85 hover:text-white"
                      : isActive
                        ? "text-[#2563EB]"
                        : "text-[#334155] hover:text-[#172B45]"
                  }`}
                >
                  <span>{link.label}</span>
                  {"badge" in link && link.badge && (
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                        link.badge === "Verified"
                          ? isHeroRoute
                            ? "bg-[#16A34A]/25 text-emerald-200"
                            : "bg-emerald-50 text-[#16A34A] border border-emerald-200"
                          : "bg-[#2563EB] text-white"
                      }`}
                    >
                      {link.badge}
                    </span>
                  )}
                </Link>
              );
            })}
            <span
              ref={indicatorRef}
              aria-hidden="true"
              className={`pointer-events-none absolute bottom-0 left-0 h-[2px] rounded-full transition-[transform,width,opacity,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isHeroRoute ? "bg-[#3B82F6]" : "bg-[#2563EB]"
              }`}
              style={{ opacity: 0 }}
            />
          </nav>

          {/* Desktop Right Controls */}
          <div className="hidden lg:flex items-center justify-self-end gap-3 shrink-0">
            {currentUser ? (
              <div className="relative flex items-center gap-2.5">
                <Link
                  to={currentUser.docsStatus === "Not Uploaded" ? "/verify" : "/rides"}
                  aria-label="Notifications & Active Rides"
                  className={`relative p-2 rounded-full transition-colors ${
                    isHeroRoute
                      ? "text-slate-200 hover:text-white hover:bg-white/10"
                      : "text-[#334155] hover:text-[#172B45] hover:bg-[#EAF2FC]"
                  }`}
                >
                  <Bell size={18} />
                  {activeRidesCount > 0 && (
                    <span
                      aria-label={`${activeRidesCount} active bookings`}
                      className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#16A34A] ring-2 ${
                        isHeroRoute ? "ring-[#0F172A]" : "ring-white"
                      }`}
                    />
                  )}
                </Link>

                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((o) => !o)}
                  aria-expanded={accountMenuOpen}
                  aria-label="Open account menu"
                  className={`flex items-center gap-1.5 p-1 pr-2 rounded-full border transition-colors cursor-pointer ${
                    isHeroRoute
                      ? "bg-white/10 hover:bg-white/15 border-white/15"
                      : "bg-[#F0F6FF] hover:bg-[#EAF2FC] border-[#D4E1F0]"
                  }`}
                >
                  <div className="w-8 h-8 rounded-full bg-[#2563EB] text-white flex items-center justify-center text-xs font-bold shrink-0">
                    {currentUser.name.charAt(0).toUpperCase()}
                  </div>
                  <ChevronDown size={14} className={isHeroRoute ? "text-slate-200" : "text-[#334155]"} />
                </button>

                {accountMenuOpen && (
                  <div className="absolute right-0 top-12 w-60 bg-white text-[#172B45] rounded-2xl border border-[#E2E8F0] shadow-[0_14px_34px_rgba(15,23,42,0.14)] py-2 z-50">
                    <div className="px-4 py-2 border-b border-[#E2E8F0]">
                      <p className="text-xs font-bold truncate">{currentUser.name}</p>
                      <p className="text-[11px] text-[#64748B] truncate">{currentUser.email}</p>
                    </div>
                    {currentUser.role === "partner" && (
                      <Link
                        to="/dashboard"
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold hover:bg-[#F0F6FF]"
                      >
                        <Store size={14} className="text-[#2563EB]" /> Partner Control Desk
                      </Link>
                    )}
                    {currentUser.role === "admin" && (
                      <Link
                        to="/admin"
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold hover:bg-[#F0F6FF]"
                      >
                        <ShieldCheck size={14} className="text-[#2563EB]" /> Admin Console
                      </Link>
                    )}
                    <Link
                      to="/explore"
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold hover:bg-[#F0F6FF]"
                    >
                      <MapPin size={14} className="text-[#2563EB]" /> Explore Fleet
                    </Link>
                    <Link
                      to="/verify"
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold hover:bg-[#F0F6FF]"
                    >
                      <FileCheck2 size={14} className="text-[#2563EB]" /> Verify KYC
                    </Link>
                    <Link
                      to="/rides"
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold hover:bg-[#F0F6FF]"
                    >
                      <Clock size={14} className="text-[#2563EB]" /> My Rides & Countdown
                    </Link>
                    <Link
                      to="/saved-places"
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold hover:bg-[#F0F6FF]"
                    >
                      <Bookmark size={14} className="text-[#2563EB]" /> Saved Places
                    </Link>
                    <Link
                      to="/payment-methods"
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold hover:bg-[#F0F6FF]"
                    >
                      <CreditCard size={14} className="text-[#2563EB]" /> Payment Methods
                    </Link>
                    <Link
                      to="/preferences"
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold hover:bg-[#F0F6FF]"
                    >
                      <SlidersHorizontal size={14} className="text-[#2563EB]" /> Ride Preferences
                    </Link>
                    <Link
                      to="/rewards"
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold hover:bg-[#F0F6FF]"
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
                  className={`px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    isHeroRoute
                      ? "text-slate-200 hover:text-white"
                      : "text-[#334155] hover:text-[#172B45]"
                  }`}
                >
                  Log in
                </Link>
                <Link
                  to="/auth"
                  className="px-4 py-2 text-xs font-bold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-[10px] transition-colors whitespace-nowrap flex items-center gap-1.5 shadow-[0_6px_16px_rgba(37,99,235,0.22)]"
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
                className="px-3 py-1.5 text-xs font-bold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-full whitespace-nowrap"
              >
                Sign In
              </Link>
            )}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className={`p-2 rounded-[10px] border cursor-pointer transition-colors ${
                isHeroRoute
                  ? "border-white/20 text-white hover:bg-white/10"
                  : "border-[#D4E1F0] text-[#172B45] hover:bg-[#F0F6FF]"
              }`}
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
        <div
          className={`lg:hidden border-t px-4 pt-3 pb-6 space-y-3 shadow-xl ${
            isHeroRoute
              ? "border-white/10 bg-[#0F172A]/95 backdrop-blur-md text-white"
              : "border-[#E2E8F0] bg-white text-[#172B45]"
          }`}
        >
          {currentUser ? (
            <div
              className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                isHeroRoute
                  ? "bg-white/10 border-white/15"
                  : "bg-[#F0F6FF] border-[#D4E1F0]"
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-full bg-[#2563EB] text-white flex items-center justify-center font-bold text-sm shrink-0">
                  {currentUser.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className={`text-sm font-bold truncate ${isHeroRoute ? "text-white" : "text-[#172B45]"}`}>
                    {currentUser.name}
                  </p>
                  <p className={`text-xs truncate tabular-nums ${isHeroRoute ? "text-blue-200" : "text-[#64748B]"}`}>
                    {currentUser.phone} · {currentUser.points} pts
                  </p>
                </div>
              </div>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase shrink-0 ${
                  isHeroRoute ? "bg-white/15 text-white" : "bg-[#DBEAFE] text-[#1D4ED8]"
                }`}
              >
                {currentUser.role}
              </span>
            </div>
          ) : (
            <Link
              to="/auth"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full py-2.5 px-4 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold rounded-[10px] flex items-center justify-center gap-2"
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
                      ? "bg-[#2563EB] text-white font-semibold"
                      : isHeroRoute
                        ? "text-slate-200 hover:bg-white/10"
                        : "text-[#172B45] hover:bg-[#F0F6FF]"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon size={16} />
                    <span>{link.label}</span>
                  </span>
                  {"badge" in link && link.badge && (
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                        isActive
                          ? "bg-white/20 text-white"
                          : isHeroRoute
                            ? "bg-white/20 text-white"
                            : "bg-[#DBEAFE] text-[#1D4ED8]"
                      }`}
                    >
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
                  className={`px-3.5 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2.5 ${
                    isHeroRoute ? "text-slate-200 hover:bg-white/10" : "text-[#172B45] hover:bg-[#F0F6FF]"
                  }`}
                >
                  <Bookmark size={16} /> <span>Saved Places</span>
                </Link>
                <Link
                  to="/payment-methods"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-3.5 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2.5 ${
                    isHeroRoute ? "text-slate-200 hover:bg-white/10" : "text-[#172B45] hover:bg-[#F0F6FF]"
                  }`}
                >
                  <CreditCard size={16} /> <span>Payment Methods</span>
                </Link>
                <Link
                  to="/preferences"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-3.5 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2.5 ${
                    isHeroRoute ? "text-slate-200 hover:bg-white/10" : "text-[#172B45] hover:bg-[#F0F6FF]"
                  }`}
                >
                  <SlidersHorizontal size={16} /> <span>Ride Preferences</span>
                </Link>
                <Link
                  to="/rewards"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-3.5 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2.5 ${
                    isHeroRoute ? "text-slate-200 hover:bg-white/10" : "text-[#172B45] hover:bg-[#F0F6FF]"
                  }`}
                >
                  <Gift size={16} /> <span>Rewards ({currentUser.points} pts)</span>
                </Link>
              </>
            )}

            {currentUser && (
              <button
                type="button"
                onClick={handleLogout}
                className={`mt-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer ${
                  isHeroRoute
                    ? "text-red-300 bg-red-500/15 hover:bg-red-500/25"
                    : "text-[#DC2626] bg-red-50 hover:bg-red-100"
                }`}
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
