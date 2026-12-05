import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { analyzeDamagePhotos, compareDamageFindings } from "../../api/ai";
import { apiRequest, ApiError } from "../../api/client";
import { CapturedPhoto, GuidedPhotoCapture } from "../../components/inspection/GuidedPhotoCapture";
import { CompareSlider } from "../../components/inspection/CompareSlider";
import { DamageComparisonResult, DamageFinding, InspectionRecord } from "../../types/ai";
import { formatINR } from "../../utils/formatters";
import { EmptyState } from "../../components/ui/StateBlocks";
import { useToast } from "../../components/ui/ToastProvider";
import {
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Camera,
  ShieldCheck,
  Sparkles,
  FileWarning,
} from "lucide-react";

type ReturnAngleResult = {
  angle: CapturedPhoto["angle"];
  previewUrl: string;
  findings: DamageFinding[];
};

export const ReturnInspectionPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { bookings } = useApp();
  const { showToast } = useToast();

  const booking = bookings.find((b) => b.id === id) || null;

  const [pickupFindings, setPickupFindings] = useState<DamageFinding[]>([]);
  const [step, setStep] = useState<"capture" | "analyzing" | "report">("capture");
  const [capturedPhotos, setCapturedPhotos] = useState<CapturedPhoto[]>([]);
  const [returnResults, setReturnResults] = useState<ReturnAngleResult[]>([]);
  const [comparison, setComparison] = useState<DamageComparisonResult | null>(null);
  const [aiUnavailableMsg, setAiUnavailableMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!booking) return;
    apiRequest<{ record: InspectionRecord }>(`/api/inspections/${booking.id}`)
      .then((res) => {
        if (res.record?.pickupFindings) {
          setPickupFindings(res.record.pickupFindings);
        }
      })
      .catch(() => {
        // No prior pickup record found yet
      });
  }, [booking]);

  if (!booking) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <EmptyState
          title="Booking not found for return inspection"
          description="We could not locate this reservation in your account. Open My Rides to select a valid booking."
          actionLabel="Back to My Rides"
          onAction={() => navigate("/rides")}
        />
      </div>
    );
  }

  const vehicleName = booking.vehicle?.model || booking.vehicleModel || "Vehicle";
  const vehicleType = booking.vehicle?.type || "bike";

  const handleCaptureComplete = async (photos: CapturedPhoto[]) => {
    setCapturedPhotos(photos);
    setStep("analyzing");
    setErrorMsg(null);
    setAiUnavailableMsg(null);
    setComparison(null);

    try {
      const resp = await analyzeDamagePhotos(
        booking.id,
        "return",
        vehicleType,
        photos.map((p) => ({ angle: p.angle, file: p.file }))
      );

      const angleMapped: ReturnAngleResult[] = photos.map((p, idx) => {
        const resObj = resp.results[idx] || resp.results.find((r) => r.angle === p.angle);
        return {
          angle: p.angle,
          previewUrl: p.previewUrl,
          findings: resObj?.findings || [],
        };
      });
      const allReturnFindings = angleMapped.flatMap((r) => r.findings);

      const cmp = await compareDamageFindings(booking.id, pickupFindings, allReturnFindings);

      setReturnResults(angleMapped);
      setComparison(cmp);

      await apiRequest(`/api/inspections/${booking.id}/return`, {
        method: "POST",
        body: JSON.stringify({
          returnFindings: allReturnFindings,
          newFindings: cmp.newFindings,
          verdict: cmp.verdict,
          indicativeRepairRangeInr: cmp.indicativeRepairRangeInr,
        }),
      });

      setSubmitted(true);
      setStep("report");
      showToast("Return inspection comparison saved.", "success");
    } catch (err: unknown) {
      const fallbackAngles: ReturnAngleResult[] = photos.map((p) => ({
        angle: p.angle,
        previewUrl: p.previewUrl,
        findings: [],
      }));
      setReturnResults(fallbackAngles);

      if (err instanceof ApiError && (err.status === 503 || err.code === "AI_UNAVAILABLE")) {
        setAiUnavailableMsg(
          err.message ||
            "Automated Gemini return comparison is currently unavailable (503). You can submit your return photos directly for manual partner inspection."
        );
      } else {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Return AI scan could not complete. You can submit photos manually."
        );
      }
      setStep("report");
    }
  };

  const handleManualSubmit = async () => {
    setErrorMsg(null);
    try {
      await apiRequest(`/api/inspections/${booking.id}/return`, {
        method: "POST",
        body: JSON.stringify({
          returnFindings: [],
          newFindings: [],
          verdict: "review_needed",
          indicativeRepairRangeInr: null,
        }),
      });
      setSubmitted(true);
      showToast("Manual return inspection logged for partner review.", "success");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save return inspection.";
      setErrorMsg(msg);
      showToast(msg, "error");
    }
  };

  const fallbackCompareImage = booking.vehicle?.images?.[0] || "/vehicles/activa-6g.jpg";

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate("/rides")}
          className="text-sm font-medium text-[#64748B] hover:text-[#0F172A] flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft size={16} /> Back to My Rides
        </button>

        <div className="text-right">
          <p className="text-[11px] font-bold text-[#64748B] uppercase tracking-wider">
            End-of-Ride Return Check • #{booking.id}
          </p>
          <p className="text-sm font-heading font-bold text-[#0F172A] capitalize">
            {vehicleName} ({vehicleType})
          </p>
        </div>
      </div>

      {step === "capture" && (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-8 shadow-xs">
          <div className="mb-6">
            <h1 className="font-heading text-xl font-bold text-[#0F172A] flex items-center gap-2">
              <Camera size={22} className="text-[#2563EB]" />
              Return Walkaround Capture
            </h1>
            <p className="text-sm text-[#64748B] mt-1">
              Photograph the {vehicleName} upon return to verify condition against your pickup baseline ({pickupFindings.length} baseline finding(s) on file).
            </p>
          </div>
          <GuidedPhotoCapture
            vehicleType={vehicleType}
            phase="return"
            onComplete={handleCaptureComplete}
            onCancel={() => navigate("/rides")}
          />
        </div>
      )}

      {step === "analyzing" && (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-12 text-center space-y-4 shadow-xs">
          <Loader2 size={44} className="animate-spin text-[#2563EB] mx-auto" />
          <h2 className="font-heading font-bold text-xl text-[#0F172A]">
            Comparing Return vs Pickup Condition
          </h2>
          <p className="text-sm text-[#64748B] max-w-md mx-auto">
            Analyzing {capturedPhotos.length} return angle(s) for {vehicleName} against pickup baseline...
          </p>
        </div>
      )}

      {step === "report" && (
        <div className="space-y-6">
          {aiUnavailableMsg && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-sm text-amber-900">
              <Sparkles size={18} className="shrink-0 mt-0.5 text-amber-700" />
              <div className="space-y-1">
                <p className="font-bold">Automated AI Comparison Unavailable (Manual Review Mode)</p>
                <p className="text-xs text-amber-800 leading-relaxed">{aiUnavailableMsg}</p>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3 text-sm text-[#DC2626]">
              <AlertTriangle size={18} className="shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-5">
            {comparison ? (
              <div
                className={`p-5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  comparison.verdict === "no_new_damage"
                    ? "bg-green-50 border-green-200"
                    : "bg-amber-50 border-amber-200"
                }`}
              >
                <div className="flex items-start gap-3">
                  {comparison.verdict === "no_new_damage" ? (
                    <CheckCircle2 size={24} className="text-[#16A34A] shrink-0 mt-0.5" />
                  ) : (
                    <FileWarning size={24} className="text-amber-700 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <h2 className="font-heading font-bold text-base text-[#0F172A]">
                      {comparison.verdict === "no_new_damage"
                        ? "Clean Return — No New Damage Detected"
                        : `${comparison.newFindings.length} Potential New Finding(s) Flagged for Review`}
                    </h2>
                    <p className="text-xs text-[#64748B] mt-0.5">{comparison.disclaimer}</p>
                  </div>
                </div>
                {comparison.indicativeRepairRangeInr && (
                  <div className="bg-white px-4 py-2 rounded-lg border border-amber-200 shrink-0">
                    <p className="text-[10px] font-bold text-[#64748B] uppercase">Indicative Range</p>
                    <p className="font-mono font-bold text-sm text-[#0F172A]">
                      {formatINR(comparison.indicativeRepairRangeInr.min)} –{" "}
                      {formatINR(comparison.indicativeRepairRangeInr.max)}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <h2 className="font-heading font-bold text-base text-[#0F172A]">
                  Manual Photo Verification Ready
                </h2>
                <p className="text-xs text-[#64748B] mt-1">
                  Automated AI bounding boxes were skipped because the AI service is offline. Inspect your captured return photos below and submit for manual partner sign-off.
                </p>
              </div>
            )}

            <div className="space-y-4">
              {returnResults.map((res) => (
                <CompareSlider
                  key={res.angle}
                  pickupImageUrl={fallbackCompareImage}
                  returnImageUrl={res.previewUrl}
                  angleLabel={`${res.angle.toUpperCase()} View`}
                  newFindings={comparison?.newFindings || []}
                />
              ))}
            </div>

            <div className="pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
              {!submitted ? (
                <button
                  type="button"
                  onClick={handleManualSubmit}
                  className="px-6 py-3 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-bold rounded-xl transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <ShieldCheck size={16} />
                  <span>Submit Return Check for Review</span>
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-3 w-full justify-between">
                  <span className="text-xs font-bold text-[#16A34A] flex items-center gap-1.5">
                    <CheckCircle2 size={16} /> Return inspection recorded on backend.
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/rides/${booking.id}/inspect/review`)}
                      className="px-4 py-2 border border-[#E2E8F0] hover:border-[#2563EB] text-xs font-bold rounded-lg text-[#0F172A] cursor-pointer"
                    >
                      View Inspection Dispute Status
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate("/rides")}
                      className="px-4 py-2 bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-bold rounded-lg cursor-pointer"
                    >
                      Back to My Rides
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
