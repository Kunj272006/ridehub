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
    <div className="max-w-md mx-auto px-4 py-12 space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#0F172A]"
        >
          <ArrowLeft size={14} /> Back to Home
        </Link>
        <span className="text-[11px] text-[#64748B]">Press Esc to return</span>
      </div>

      <div className="text-center space-y-2">
        <div className="w-12 h-12 rounded-xl bg-[#0F172A] text-white flex items-center justify-center mx-auto shadow-sm">
          <Lock size={20} />
        </div>
        <span className="eyebrow-label block">VERIFIED MOBILE AUTHENTICATION</span>
        <h1 className="font-heading font-bold text-2xl text-[#0F172A]">
          {isOtpStep ? "Verify OTP Code" : "Sign In to RideHub"}
        </h1>
        <p className="text-xs text-[#64748B]">
          {isOtpStep
            ? `Verification required for ${formattedPhone || phone}`
            : "One verified Indian mobile number maps to one RideHub account."}
        </p>
      </div>

      {currentUser && !isOtpStep && (
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-bold text-[#0F172A]">Signed in as {currentUser.name}</p>
              <p className="text-[#64748B]">
                {currentUser.phone} · <span className="uppercase font-semibold">{currentUser.role}</span>
              </p>
            </div>
            <ShieldCheck size={18} className="text-[#16A34A]" />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => navigateAfterLogin(currentUser.role)}
              className="flex-1 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold rounded-lg cursor-pointer"
            >
              Continue to {currentUser.role === "partner" ? "Partner Desk" : currentUser.role === "admin" ? "Admin Console" : "Marketplace"}
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="px-3 py-2 bg-white border border-red-200 text-[#DC2626] font-semibold rounded-lg flex items-center gap-1 cursor-pointer"
            >
              <LogOut size={13} /> Sign Out
            </button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-xs space-y-4">
        {errorMessage && (
          <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-[#DC2626] flex items-start gap-2">
            <AlertCircle size={15} className="shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {statusMessage && (
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-[#1D4ED8]">
            {statusMessage}
          </div>
        )}

        {!isOtpStep ? (
          <form onSubmit={handleSendOtp} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <label htmlFor="auth-name" className="text-xs font-semibold text-[#0F172A] block">
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Aarav Sharma"
                autoComplete="name"
                className="w-full px-3 py-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-xs font-medium text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="auth-email" className="text-xs font-semibold text-[#0F172A] block">
                Email Address <span className="text-[#DC2626]">*</span>
              </label>
              <div className="relative">
                <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@domain.com"
                  autoComplete="email"
                  className="w-full pl-9 pr-3 py-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-xs font-medium text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="auth-phone" className="text-xs font-semibold text-[#0F172A] block">
                Indian Mobile Number (10 digits) <span className="text-[#DC2626]">*</span>
              </label>
              <div className="relative">
                <Phone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]" />
                <input
                  id="auth-phone"
                  type="tel"
                  inputMode="numeric"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  autoComplete="tel"
                  className="w-full pl-9 pr-3 py-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-xs font-medium text-[#0F172A] focus:outline-none focus:border-[#2563EB] tabular-nums"
                />
              </div>
              <p className="text-[11px] text-[#64748B]">
                Must be a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.
              </p>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 text-white font-heading font-bold text-sm rounded-xl transition-colors cursor-pointer"
            >
              {isSubmitting ? "Sending Verification Code..." : "Send Verification OTP Code"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyAndLogin} className="space-y-4">
            {devOtpPreview && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900">
                <strong>Staging OTP Preview:</strong>{" "}
                <code className="font-mono font-bold text-sm">{devOtpPreview}</code>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="auth-otp" className="text-xs font-semibold text-[#0F172A] block">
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
                className="w-full px-3 py-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-base font-mono font-bold text-center tracking-widest text-[#0F172A] focus:outline-none focus:border-[#2563EB] tabular-nums"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting || otpCode.length !== 6}
              className="w-full py-3 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 text-white font-heading font-bold text-sm rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-2"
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
                className="text-[#64748B] hover:text-[#0F172A] font-medium cursor-pointer"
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
        <div className="bg-amber-50 p-4 rounded-xl border border-amber-200 space-y-2 text-xs">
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
                className="py-2 px-2 bg-white hover:bg-amber-100 border border-amber-300 rounded-lg font-semibold text-[#0F172A] cursor-pointer"
              >
                {demo.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
