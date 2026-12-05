import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { apiRequest } from "../../api/client";
import { InspectionRecord } from "../../types/ai";
import { formatINR, formatDateTime } from "../../utils/formatters";
import { EmptyState, ErrorState } from "../../components/ui/StateBlocks";
import { useToast } from "../../components/ui/ToastProvider";
import {
  ArrowLeft,
  ShieldAlert,
  CheckCircle2,
  Gavel,
  Send,
  Loader2,
  FileCheck,
} from "lucide-react";

export const InspectionReviewPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { currentUser, bookings } = useApp();
  const { showToast } = useToast();

  const isPartnerOrAdmin = currentUser?.role === "partner" || currentUser?.role === "admin";
  const booking = bookings.find((b) => b.id === id) || null;

  const [record, setRecord] = useState<InspectionRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [deductionInput, setDeductionInput] = useState("0");
  const [notesInput, setNotesInput] = useState("");
  const [disputeComment, setDisputeComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      setLoadError("Missing booking reference.");
      return;
    }
    setLoading(true);
    setLoadError(null);
    apiRequest<{ record: InspectionRecord }>(`/api/inspections/${id}`)
      .then((res) => {
        setRecord(res.record);
        setDeductionInput(String(res.record.shopkeeperDeductionProposal ?? 0));
        setNotesInput(res.record.shopkeeperNotes || "");
      })
      .catch((err: unknown) => {
        setLoadError(err instanceof Error ? err.message : "Failed to load inspection record.");
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handleSubmitProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !isPartnerOrAdmin) return;
    const amount = Math.max(0, parseInt(deductionInput, 10) || 0);
    setSubmitting(true);
    try {
      const res = await apiRequest<{ record: InspectionRecord }>(
        `/api/partner/inspections/${id}/review`,
        {
          method: "POST",
          body: JSON.stringify({
            deductionProposal: amount,
            notes: notesInput.trim() || "Inspected by fleet partner.",
          }),
        }
      );
      setRecord(res.record);
      showToast("Deposit deduction proposal saved.", "success");
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Failed to submit review.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCustomerDecision = async (accept: boolean) => {
    if (!id) return;
    if (!accept && !disputeComment.trim()) {
      showToast("Please explain your reason before disputing.", "error");
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<{ record: InspectionRecord }>(`/api/inspections/${id}/respond`, {
        method: "POST",
        body: JSON.stringify({
          accept,
          comment: accept ? undefined : disputeComment.trim(),
        }),
      });
      setRecord(res.record);
      showToast(
        accept ? "Settlement confirmed and resolved." : "Dispute logged for support review.",
        accept ? "success" : "info"
      );
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Failed to record response.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const backTarget = isPartnerOrAdmin ? "/dashboard/bookings" : "/rides";
  const backLabel = isPartnerOrAdmin ? "Back to Partner Dashboard" : "Back to My Rides";

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 flex flex-col items-center justify-center gap-3 text-[#64748B]">
        <Loader2 size={28} className="animate-spin text-[#2563EB]" />
        <p className="text-sm font-medium">Loading inspection audit trail...</p>
      </div>
    );
  }

  if (loadError || !record) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 space-y-4">
        <ErrorState
          title="Inspection Record Unavailable"
          message={loadError || "No digital inspection has been submitted for this booking yet."}
        />
        <div className="text-center">
          <button
            type="button"
            onClick={() => navigate(backTarget)}
            className="px-4 py-2 bg-[#0F172A] text-white text-xs font-bold rounded-lg cursor-pointer"
          >
            {backLabel}
          </button>
        </div>
      </div>
    );
  }

  const deposit = booking?.deposit ?? 2000;
  const proposedDeduction = record.shopkeeperDeductionProposal ?? 0;
  const refundableAmount = Math.max(0, deposit - proposedDeduction);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate(backTarget)}
          className="text-sm font-medium text-[#64748B] hover:text-[#0F172A] flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft size={16} /> {backLabel}
        </button>

        <span
          className={`text-xs font-bold px-3 py-1 rounded-full border ${
            record.status === "resolved"
              ? "bg-green-50 text-[#16A34A] border-green-200"
              : "bg-amber-50 text-amber-800 border-amber-200"
          }`}
        >
          Status: {record.status.replace(/_/g, " ").toUpperCase()}
        </span>
      </div>

      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E8F0] pb-4">
          <div>
            <h1 className="font-heading text-xl font-bold text-[#0F172A] flex items-center gap-2">
              <FileCheck size={22} className="text-[#2563EB]" />
              Inspection & Deposit Settlement • #{record.bookingId}
            </h1>
            <p className="text-xs text-[#64748B] mt-1">
              {booking?.vehicle?.model || booking?.vehicleModel || "Rental Vehicle"} • Escrowed Security Deposit: {formatINR(deposit)}
            </p>
          </div>
          {record.pickupSignedAt && (
            <span className="text-xs text-[#64748B]">
              Baseline signed: {formatDateTime(record.pickupSignedAt)}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
            <p className="text-[11px] font-bold text-[#64748B] uppercase">Pickup Findings</p>
            <p className="font-heading font-bold text-2xl text-[#0F172A] mt-1">
              {record.pickupFindings?.length || 0}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
            <p className="text-[11px] font-bold text-[#64748B] uppercase">New Return Findings</p>
            <p className="font-heading font-bold text-2xl text-[#0F172A] mt-1">
              {record.newFindings?.length || 0}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
            <p className="text-[11px] font-bold text-[#64748B] uppercase">Net Refundable Deposit</p>
            <p className="font-mono font-bold text-2xl text-[#16A34A] mt-1">
              {formatINR(refundableAmount)}
            </p>
          </div>
        </div>

        {record.newFindings && record.newFindings.length > 0 ? (
          <div className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
              Flagged Differences
            </h2>
            {record.newFindings.map((f) => (
              <div
                key={f.id}
                className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start justify-between gap-3 text-xs"
              >
                <div>
                  <p className="font-bold text-[#0F172A] capitalize">
                    {f.type.replace("_", " ")} • {f.location}
                  </p>
                  <p className="text-[#64748B] mt-0.5">{f.description}</p>
                </div>
                <span className="px-2 py-0.5 rounded bg-white border border-amber-200 font-bold text-amber-800 uppercase">
                  {f.severity}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<CheckCircle2 size={22} className="text-[#16A34A]" />}
            title="Zero new damages reported"
            description="No new damage items have been flagged beyond the pickup baseline."
          />
        )}

        {isPartnerOrAdmin && (
          <form onSubmit={handleSubmitProposal} className="pt-5 border-t border-[#E2E8F0] space-y-4">
            <h2 className="font-heading font-bold text-base text-[#0F172A] flex items-center gap-2">
              <Gavel size={18} className="text-[#2563EB]" />
              Partner Deduction Determination
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1">
                  Proposed Deposit Deduction (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  max={deposit}
                  value={deductionInput}
                  onChange={(e) => setDeductionInput(e.target.value)}
                  className="w-full px-3 py-2.5 border border-[#E2E8F0] rounded-lg text-sm font-mono font-bold focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1">
                  Partner Inspection Notes
                </label>
                <input
                  type="text"
                  value={notesInput}
                  onChange={(e) => setNotesInput(e.target.value)}
                  placeholder="Describe repair basis or confirm full refund"
                  className="w-full px-3 py-2.5 border border-[#E2E8F0] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:bg-slate-300 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-2 cursor-pointer"
            >
              {submitting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
              <span>Save Settlement Proposal</span>
            </button>
          </form>
        )}

        {!isPartnerOrAdmin && record.status !== "resolved" && (
          <div className="pt-5 border-t border-[#E2E8F0] space-y-4">
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
              <p className="text-xs font-bold text-[#0F172A]">
                Partner Settlement Proposal: {formatINR(proposedDeduction)} deduction
              </p>
              <p className="text-xs text-[#64748B]">
                {record.shopkeeperNotes || "Awaiting or completed inspection assessment."}
              </p>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-[#0F172A]">
                Dispute Explanation (required if contesting proposal)
              </label>
              <textarea
                rows={2}
                value={disputeComment}
                onChange={(e) => setDisputeComment(e.target.value)}
                placeholder="Explain if any mark was already present in pickup photos..."
                className="w-full p-3 border border-[#E2E8F0] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleCustomerDecision(true)}
                className="px-5 py-2.5 bg-[#16A34A] hover:bg-green-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 size={14} /> Accept & Close Settlement
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleCustomerDecision(false)}
                className="px-5 py-2.5 bg-red-50 hover:bg-red-100 border border-red-200 text-[#DC2626] text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <ShieldAlert size={14} /> Raise Official Dispute
              </button>
            </div>
          </div>
        )}

        {record.status === "resolved" && (
          <div className="p-4 rounded-xl bg-green-50 border border-green-200 flex items-center gap-2.5 text-xs text-[#16A34A]">
            <CheckCircle2 size={18} className="shrink-0" />
            <span>
              {record.customerDisputed
                ? `Dispute logged (${record.customerDisputeComment}). Escrow holds settled amount pending support arbitration.`
                : `Settlement confirmed (${formatINR(proposedDeduction)} deducted, ${formatINR(refundableAmount)} released).`}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
