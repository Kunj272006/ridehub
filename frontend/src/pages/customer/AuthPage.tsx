import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { isValidIndianPhone } from "../../utils/dateUtils";
import { ApiError } from "../../api/client";
import {
  Mail,
  Phone,
  Lock,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Clock,
  LogOut,
  ShieldCheck,
} from "lucide-react";

export const AuthPage: React.FC = () => {
  const { currentUser, sendOtp, verifyOtp, logout, demoModeEnabled, demoLogin } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTarget = searchParams.get("redirect");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [formattedPhone, setFormattedPhone] = useState("");
  const [isOtpStep, setIsOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [devOtpPreview, setDevOtpPreview] = useState<string | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const t = setInterval(() => setCooldownSeconds((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldownSeconds]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isOtpStep) {
          setIsOtpStep(false);
          setOtpCode("");
          setErrorMessage("");
        } else {
          navigate("/");
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOtpStep, navigate]);

  const navigateAfterLogin = (role: string) => {
    if (redirectTarget && redirectTarget.startsWith("/")) {
      navigate(redirectTarget, { replace: true });
      return;
    }
    if (role === "partner") navigate("/dashboard", { replace: true });
    else if (role === "admin") navigate("/admin", { replace: true });
    else navigate("/explore", { replace: true });
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setStatusMessage("");

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    if (!isValidIndianPhone(phone)) {
      setErrorMessage("Enter a valid 10-digit Indian mobile number starting with 6-9 (letters are not allowed).");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await sendOtp({ name: name.trim(), email: email.trim(), phone: phone.trim() });
      setFormattedPhone(res.phone);
      setCooldownSeconds(res.resendCooldownSeconds || 30);
      setDevOtpPreview(res.devOtpPreview || null);
      setOtpCode("");
      setIsOtpStep(true);
      setStatusMessage(`6-digit OTP sent to ${res.phone}. Valid for ${Math.round(res.expiresInSeconds / 60)} minutes.`);
    } catch (err: unknown) {
      setErrorMessage(err instanceof ApiError ? err.message : "Failed to send OTP.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (cooldownSeconds > 0 || isSubmitting) return;
    setErrorMessage("");
    setIsSubmitting(true);
    try {
      const res = await sendOtp({ name: name.trim(), email: email.trim(), phone: phone.trim() });
      setCooldownSeconds(res.resendCooldownSeconds || 30);
      setDevOtpPreview(res.devOtpPreview || null);
      setStatusMessage(`New OTP sent to ${res.phone}.`);
    } catch (err: unknown) {
      setErrorMessage(err instanceof ApiError ? err.message : "Unable to resend OTP yet.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyAndLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (!/^\d{6}$/.test(otpCode.trim())) {
      setErrorMessage("Please enter the 6-digit numeric OTP code.");
      return;
    }

    setIsSubmitting(true);
    try {
      const user = await verifyOtp({ phone: phone.trim(), otp: otpCode.trim() });
      navigateAfterLogin(user.role);
    } catch (err: unknown) {
      setErrorMessage(err instanceof ApiError ? err.message : "OTP verification failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F8FAFC] py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-5">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#52677F] hover:text-[#172B45] transition-colors"
          >
            <ArrowLeft size={14} /> Back to Home
          </Link>
          <span className="text-[11px] font-medium text-[#64748B]">Press Esc to return</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 bg-white rounded-3xl border border-[#D4E1F0] shadow-[0_18px_46px_rgba(15,23,42,0.07)] overflow-hidden">
          {/* Left Travel Visual Panel */}
          <aside className="lg:col-span-5 relative overflow-hidden bg-[#0F172A] text-white p-7 sm:p-8 flex flex-col justify-between min-h-[240px] lg:min-h-[540px]">
            <img
              src="/images/hero-himalayan-rider.jpg"
              alt="Motorcycle rider along Himalayan mountain highway"
              className="absolute inset-0 w-full h-full object-cover object-[72%_45%] opacity-75 pointer-events-none select-none"
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  "linear-gradient(180deg, rgba(15,23,42,0.72) 0%, rgba(15,23,42,0.45) 45%, rgba(15,23,42,0.92) 100%)",
              }}
            />

            <div className="relative z-10 flex items-center justify-between gap-2">
              <img src="/logo-ridehub.png" alt="RideHub" className="h-9 w-auto object-contain" />
              <span className="px-2.5 py-1 rounded-full bg-white/15 border border-white/20 text-[10px] font-bold uppercase tracking-wider text-blue-100">
                Verified Access
              </span>
            </div>

            <div className="relative z-10 space-y-4 mt-8 lg:mt-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#93C5FD]">
                Mountain Breeze Mobility Pass
              </p>
              <h2 className="font-heading text-2xl sm:text-[28px] font-bold leading-tight text-white">
                One account for every commute and getaway.
              </h2>
              <p className="text-xs sm:text-sm text-slate-200/90 leading-relaxed">
                Verify once with your Indian mobile number to unlock verified partner rentals, digital inspection passes, and transparent trip receipts.
              </p>

              <div className="hidden sm:grid grid-cols-1 gap-2.5 pt-2 border-t border-white/15 text-xs text-slate-100">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck size={15} className="text-[#60A5FA] shrink-0" />
                  <span>6-digit OTP protection mapped per unique mobile</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 size={15} className="text-[#60A5FA] shrink-0" />
                  <span>Instant access to saved hubs, payments & KYC vault</span>
                </div>
              </div>
            </div>
          </aside>

          {/* Right Form Surface */}
          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-center space-y-5 bg-[#FFFFFF]">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#EAF2FC] border border-[#D4E1F0] text-[#2563EB] text-[10px] font-bold uppercase tracking-wider">
                <Lock size={11} />
                <span>Verified Mobile Authentication</span>
              </div>
              <h1 className="font-heading font-bold text-2xl sm:text-[28px] text-[#172B45]">
                {isOtpStep ? "Verify OTP Code" : "Sign In to RideHub"}
              </h1>
              <p className="text-xs sm:text-sm text-[#52677F]">
                {isOtpStep
                  ? `Verification required for ${formattedPhone || phone}`
                  : "One verified Indian mobile number maps to one RideHub account."}
              </p>
            </div>

            {currentUser && !isOtpStep && (
              <div className="bg-[#F0F6FF] border border-[#D4E1F0] rounded-2xl p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-[#172B45]">Signed in as {currentUser.name}</p>
                    <p className="text-[#52677F]">
                      {currentUser.phone} · <span className="uppercase font-semibold">{currentUser.role}</span>
                    </p>
                  </div>
                  <ShieldCheck size={18} className="text-[#16A34A] shrink-0" />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => navigateAfterLogin(currentUser.role)}
                    className="flex-1 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold rounded-[10px] cursor-pointer transition-colors"
                  >
                    Continue to{" "}
                    {currentUser.role === "partner"
                      ? "Partner Desk"
                      : currentUser.role === "admin"
                        ? "Admin Console"
                        : "Marketplace"}
                  </button>
                  <button
                    type="button"
                    onClick={() => void logout()}
                    className="px-3.5 py-2.5 bg-white border border-red-200 text-[#DC2626] font-semibold rounded-[10px] flex items-center gap-1 cursor-pointer hover:bg-red-50 transition-colors"
                  >
                    <LogOut size={13} /> Sign Out
                  </button>
                </div>
              </div>
            )}

            <div className="bg-[#F8FBFF] rounded-2xl p-5 sm:p-6 border border-[#D4E1F0] space-y-4">
              {errorMessage && (
                <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-[#DC2626] flex items-start gap-2">
                  <AlertCircle size={15} className="shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {statusMessage && (
                <div className="p-3 bg-[#DBEAFE]/70 border border-[#BFDBFE] rounded-xl text-xs text-[#1D4ED8]">
                  {statusMessage}
                </div>
              )}

              {!isOtpStep ? (
                <form onSubmit={handleSendOtp} className="space-y-4" noValidate>
                  <div className="space-y-1.5">
                    <label htmlFor="auth-name" className="text-xs font-semibold text-[#172B45] block">
                      Full Name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Aarav Sharma"
                      autoComplete="name"
                      className="w-full px-3.5 py-2.5 bg-[#FFFFFF] border border-[#D4E1F0] rounded-[11px] text-xs sm:text-sm font-medium text-[#172B45] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#2563EB] transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="auth-email" className="text-xs font-semibold text-[#172B45] block">
                      Email Address <span className="text-[#DC2626]">*</span>
                    </label>
                    <div className="relative">
                      <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#52677F]" />
                      <input
                        id="auth-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@domain.com"
                        autoComplete="email"
                        className="w-full pl-10 pr-3.5 py-2.5 bg-[#FFFFFF] border border-[#D4E1F0] rounded-[11px] text-xs sm:text-sm font-medium text-[#172B45] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#2563EB] transition-colors"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="auth-phone" className="text-xs font-semibold text-[#172B45] block">
                      Indian Mobile Number (10 digits) <span className="text-[#DC2626]">*</span>
                    </label>
                    <div className="relative">
                      <Phone size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#52677F]" />
                      <input
                        id="auth-phone"
                        type="tel"
                        inputMode="numeric"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        autoComplete="tel"
                        className="w-full pl-10 pr-3.5 py-2.5 bg-[#FFFFFF] border border-[#D4E1F0] rounded-[11px] text-xs sm:text-sm font-medium text-[#172B45] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#2563EB] tabular-nums transition-colors"
                      />
                    </div>
                    <p className="text-[11px] text-[#52677F]">
                      Must be a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 text-white font-heading font-bold text-sm rounded-[12px] transition-colors cursor-pointer shadow-[0_8px_20px_rgba(37,99,235,0.24)]"
                  >
                    {isSubmitting ? "Sending Verification Code..." : "Send Verification OTP Code"}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyAndLogin} className="space-y-4">
                  {devOtpPreview && (
                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center justify-between gap-2 flex-wrap">
                      <div>
                        <strong>Dev OTP Preview:</strong>{" "}
                        <code className="font-mono font-bold text-sm">{devOtpPreview}</code>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setOtpCode(devOtpPreview);
                          setErrorMessage("");
                        }}
                        className="px-2.5 py-1 rounded-lg bg-amber-900 hover:bg-amber-800 text-white font-semibold cursor-pointer transition-colors"
                      >
                        Use Code
                      </button>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label htmlFor="auth-otp" className="text-xs font-semibold text-[#172B45] block">
                      6-Digit Verification OTP
                    </label>
                    <input
                      id="auth-otp"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                      placeholder="Enter 6-digit code"
                      autoComplete="one-time-code"
                      className="w-full px-3.5 py-3 bg-[#FFFFFF] border border-[#D4E1F0] rounded-[11px] text-base font-mono font-bold text-center tracking-widest text-[#172B45] focus:outline-none focus:border-[#2563EB] tabular-nums"
                    />
                    {!devOtpPreview && (
                      <p className="text-[11px] text-[#64748B]">
                        Enter the 6-digit code sent to your mobile number, or enable{" "}
                        <code className="font-mono">OTP_SMS_WEBHOOK_URL</code> / non-production{" "}
                        <code className="font-mono">ALLOW_DEV_OTP_PREVIEW</code> on your backend.
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting || otpCode.length !== 6}
                    className="w-full py-3 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 text-white font-heading font-bold text-sm rounded-[12px] transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(37,99,235,0.24)]"
                  >
                    <CheckCircle2 size={16} />
                    <span>{isSubmitting ? "Verifying..." : "Verify OTP & Sign In"}</span>
                  </button>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsOtpStep(false);
                        setOtpCode("");
                        setErrorMessage("");
                      }}
                      className="text-[#52677F] hover:text-[#172B45] font-medium cursor-pointer"
                    >
                      ← Edit Mobile Number
                    </button>

                    <button
                      type="button"
                      disabled={cooldownSeconds > 0 || isSubmitting}
                      onClick={() => void handleResendOtp()}
                      className="text-[#2563EB] hover:text-[#1D4ED8] disabled:text-[#64748B] font-semibold flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <Clock size={12} />
                      <span>{cooldownSeconds > 0 ? `Resend in ${cooldownSeconds}s` : "Resend OTP"}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Demo mode ONLY rendered if explicit staging flag is active on server */}
            {demoModeEnabled && (
              <div className="bg-amber-50 p-4 rounded-2xl border border-amber-200 space-y-2 text-xs">
                <span className="font-bold text-amber-900 block">Staging Demo Accounts (Non-Production Only)</span>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "user-cust-1", label: "Customer" },
                    { id: "user-shop-1", label: "Partner" },
                    { id: "user-admin-1", label: "Admin" },
                  ].map((demo) => (
                    <button
                      key={demo.id}
                      type="button"
                      onClick={async () => {
                        const u = await demoLogin(demo.id);
                        navigateAfterLogin(u.role);
                      }}
                      className="py-2 px-2 bg-white hover:bg-amber-100 border border-amber-300 rounded-lg font-semibold text-[#172B45] cursor-pointer transition-colors"
                    >
                      {demo.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
