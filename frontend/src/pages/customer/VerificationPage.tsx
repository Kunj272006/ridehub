import React, { useState, useRef } from "react";
import { Link } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { ApiError } from "../../api/client";
import { PageBanner } from "../../components/common/PageBanner";
import {
  FileCheck2,
  Upload,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Clock,
  AlertCircle,
  CreditCard,
  Bike,
  Lock,
} from "lucide-react";

export const VerificationPage: React.FC = () => {
  const { currentUser, submitKyc } = useApp();
  const [dlNumber, setDlNumber] = useState("");
  const [dlFile, setDlFile] = useState<File | null>(null);
  const [idFile, setIdFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const licenceInputRef = useRef<HTMLInputElement>(null);
  const idInputRef = useRef<HTMLInputElement>(null);

  if (!currentUser) return null;

  const handleSubmitKyc = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!dlFile && !dlNumber.trim()) {
      setErrorMsg("Please upload your Driving Licence image/PDF or enter a valid DL number.");
      return;
    }
    if (!idFile) {
      setErrorMsg("Please upload a Government ID document (Masked Aadhaar / Passport / Voter ID).");
      return;
    }

    const formData = new FormData();
    if (dlFile) formData.append("drivingLicence", dlFile);
    if (dlNumber.trim()) formData.append("drivingLicenceNumber", dlNumber.trim());
    formData.append("nationalId", idFile);

    setIsSubmitting(true);
    try {
      await submitKyc(formData);
      setSuccessMsg(
        "KYC documents encrypted and submitted. Status is now Under Review by RideHub Trust Admin."
      );
    } catch (err: unknown) {
      setErrorMsg(err instanceof ApiError ? err.message : "Failed to submit KYC documents.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="pb-16">
      {/* Verification Scenic Mountain Banner */}
      <PageBanner
        eyebrow="Identity & Licence Vault"
        title="Verify Your Documents"
        accentWord="Documents"
        subtitle="Quick paperless identity and licence check to unlock verified self-drive pickups across India."
        backTo="/explore"
        backLabel="Back to Results"
        breadcrumbs={[{ label: "Rentals", to: "/rentals" }, { label: "Document Verification" }]}
        rightBadge={
          currentUser.docsStatus === "Verified" ? (
            <span className="verified-seal">
              <CheckCircle2 size={13} /> Verified (+150 Points Credited)
            </span>
          ) : currentUser.docsStatus === "Under Review" ? (
            <span className="inline-flex items-center gap-1.5 bg-[#2563EB] text-white px-3.5 py-1.5 rounded-full text-xs font-bold shadow-sm">
              <Clock size={13} /> Under Admin Review
            </span>
          ) : currentUser.docsStatus === "Rejected" ? (
            <span className="inline-flex items-center gap-1.5 bg-[#DC2626] text-white px-3.5 py-1.5 rounded-full text-xs font-bold">
              <AlertCircle size={13} /> Rejected — Re-upload Needed
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 bg-white/15 border border-white/25 backdrop-blur-md text-white px-3.5 py-1.5 rounded-full text-xs font-semibold">
              Action Required Before Pickup
            </span>
          )
        }
      />

      <div className="-mt-10 sm:-mt-12 relative z-20 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 sm:p-8 shadow-[0_18px_46px_rgba(15,23,42,0.08)] grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Vertical Verification Stepper & Privacy Assurance matching Screen 13 Boards */}
          <aside className="lg:col-span-4 space-y-5 lg:border-r lg:border-[#E2E8F0] lg:pr-6">
            <div className="space-y-3">
              {[
                {
                  num: 1,
                  title: "Select Vehicle",
                  sub: "Choose your bike, scooty or SUV",
                  icon: Bike,
                  done: true,
                },
                {
                  num: 2,
                  title: "Verify Documents",
                  sub: "Driving Licence & Masked Govt ID",
                  icon: FileCheck2,
                  active: true,
                },
                {
                  num: 3,
                  title: "Checkout & Payment",
                  sub: "Complete booking & lock slot",
                  icon: CreditCard,
                },
              ].map((step) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.num}
                    className={`p-3.5 rounded-2xl border flex items-center gap-3 ${
                      step.active
                        ? "bg-[#EAF2FC] border-[#2563EB]"
                        : step.done
                          ? "bg-green-50/70 border-green-200"
                          : "bg-[#F8FAFC] border-[#E2E8F0]"
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${
                        step.active
                          ? "bg-[#2563EB] text-white"
                          : step.done
                            ? "bg-[#16A34A] text-white"
                            : "bg-white border border-[#E2E8F0] text-[#64748B]"
                      }`}
                    >
                      {step.done ? <CheckCircle2 size={16} /> : <Icon size={16} />}
                    </div>
                    <div className="min-w-0">
                      <p className="font-heading font-bold text-xs text-[#172B45]">{step.title}</p>
                      <p className="text-[11px] text-[#64748B] truncate">{step.sub}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="p-4 rounded-2xl bg-[#F0F6FF] border border-[#DCE6F5] space-y-2 text-xs">
              <div className="flex items-center gap-2 font-bold text-[#172B45]">
                <Lock size={14} className="text-[#2563EB]" />
                <span>Your documents stay protected</span>
              </div>
              <p className="text-[11px] text-[#475569] leading-relaxed">
                Files are encrypted server-side and never written into browser storage. Garages never retain physical IDs.
              </p>
              <ul className="space-y-1 text-[11px] text-[#15803D] font-semibold pt-1">
                <li>✓ +150 Loyalty Points on Approval</li>
                <li>✓ Reusable across all RideHub hubs</li>
              </ul>
            </div>
          </aside>

          {/* Right Form Upload Panel matching Screen 13 */}
          <form onSubmit={handleSubmitKyc} className="lg:col-span-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
              <div>
                <h2 className="font-heading font-bold text-lg sm:text-xl text-[#172B45]">
                  Upload Required Documents
                </h2>
                <p className="text-xs text-[#64748B]">
                  Accepted formats: JPG, PNG, WebP, or PDF (max 5 MB per file).
                </p>
              </div>
              <Link
                to="/explore"
                className="text-xs font-bold text-[#2563EB] hover:underline flex items-center gap-1"
              >
                <span>Browse Fleet</span>
                <ArrowRight size={13} />
              </Link>
            </div>

            {currentUser.docsStatus === "Rejected" && currentUser.kycRejectionReason && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-[#DC2626] flex items-center gap-2"
              >
                <AlertCircle size={16} className="shrink-0" />
                <span>Rejection note: {currentUser.kycRejectionReason}</span>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-[#DC2626] flex items-center gap-2"
              >
                <AlertCircle size={16} className="shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="p-3.5 rounded-xl bg-green-50 border border-green-200 text-xs text-[#16A34A] flex items-center gap-2 font-medium">
                <CheckCircle2 size={16} className="shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* Document Item 1: Driving Licence */}
            <div className="p-4 sm:p-5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#EAF2FC] text-[#2563EB] flex items-center justify-center shrink-0">
                    <FileCheck2 size={18} />
                  </div>
                  <div>
                    <h3 className="font-heading font-bold text-sm text-[#172B45]">
                      1. Driving Licence <span className="text-[#DC2626]">*</span>
                    </h3>
                    <p className="text-xs text-[#64748B]">
                      Clear front photo or PDF showing valid licence number & expiry.
                    </p>
                  </div>
                </div>

                <input
                  id="kyc-dl-file"
                  type="file"
                  ref={licenceInputRef}
                  className="hidden"
                  accept="image/*,.pdf"
                  onChange={(e) => setDlFile(e.target.files?.[0] || null)}
                />
                <button
                  type="button"
                  onClick={() => licenceInputRef.current?.click()}
                  className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer ${
                    dlFile
                      ? "bg-green-50 border-green-200 text-[#15803D]"
                      : "bg-white hover:bg-blue-50 border-[#E2E8F0] hover:border-[#2563EB] text-[#172B45]"
                  }`}
                >
                  {dlFile ? <CheckCircle2 size={14} /> : <Upload size={14} />}
                  <span className="max-w-[160px] truncate">
                    {dlFile ? dlFile.name : "Upload File"}
                  </span>
                </button>
              </div>

              <div className="pt-2 border-t border-[#E2E8F0]">
                <label
                  htmlFor="kyc-dl-number"
                  className="text-[11px] font-semibold text-[#64748B] block mb-1"
                >
                  Driving Licence Number (Optional if uploading file)
                </label>
                <input
                  id="kyc-dl-number"
                  type="text"
                  value={dlNumber}
                  onChange={(e) => setDlNumber(e.target.value)}
                  placeholder="e.g. GA01-20210012345"
                  className="w-full px-3 py-2 bg-white border border-[#E2E8F0] rounded-lg text-xs font-mono text-[#172B45]"
                />
              </div>
            </div>

            {/* Document Item 2: Masked Govt ID */}
            <div className="p-4 sm:p-5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#EAF2FC] text-[#2563EB] flex items-center justify-center shrink-0">
                  <ShieldCheck size={18} />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-sm text-[#172B45]">
                    2. Government ID (Masked Aadhaar / Passport / Voter ID){" "}
                    <span className="text-[#DC2626]">*</span>
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    Mask the first 8 Aadhaar digits before uploading. Authorized partner audit only.
                  </p>
                </div>
              </div>

              <input
                id="kyc-id-file"
                type="file"
                ref={idInputRef}
                className="hidden"
                accept="image/*,.pdf"
                onChange={(e) => setIdFile(e.target.files?.[0] || null)}
              />
              <button
                type="button"
                onClick={() => idInputRef.current?.click()}
                className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer ${
                  idFile
                    ? "bg-green-50 border-green-200 text-[#15803D]"
                    : "bg-white hover:bg-blue-50 border-[#E2E8F0] hover:border-[#2563EB] text-[#172B45]"
                }`}
              >
                {idFile ? <CheckCircle2 size={14} /> : <Upload size={14} />}
                <span className="max-w-[160px] truncate">{idFile ? idFile.name : "Upload File"}</span>
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
              <span className="text-xs text-[#64748B] flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-[#16A34A]" />
                Encrypted TLS upload · Reviewed by RideHub Trust Operations
              </span>

              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-3 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 text-white font-heading font-bold text-sm rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-xs"
              >
                <FileCheck2 size={16} />
                <span>
                  {isSubmitting ? "Encrypting & Submitting..." : "Submit KYC Documents"}
                </span>
                <ArrowRight size={15} />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
