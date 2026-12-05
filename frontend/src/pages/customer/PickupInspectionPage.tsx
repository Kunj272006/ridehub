import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { analyzeDamagePhotos } from "../../api/ai";
import { apiRequest, ApiError } from "../../api/client";
import { CapturedPhoto, GuidedPhotoCapture } from "../../components/inspection/GuidedPhotoCapture";
import { BoundingBoxCanvas } from "../../components/inspection/BoundingBoxCanvas";
import { DamageFinding } from "../../types/ai";
import { EmptyState } from "../../components/ui/StateBlocks";
import { useToast } from "../../components/ui/ToastProvider";
import {
  ArrowLeft,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Camera,
  Sparkles,
} from "lucide-react";

type ExtendedAnalysisResult = {
  angle: CapturedPhoto["angle"];
  previewUrl: string;
  findings: DamageFinding[];
  qualityOk: boolean;
  problems: string[];
};

export const PickupInspectionPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { bookings } = useApp();
  const { showToast } = useToast();

  const booking = bookings.find((b) => b.id === id) || null;

  const [step, setStep] = useState<"capture" | "analyzing" | "review">("capture");
  const [capturedPhotos, setCapturedPhotos] = useState<CapturedPhoto[]>([]);
  const [analysisResults, setAnalysisResults] = useState<ExtendedAnalysisResult[]>([]);
  const [aiUnavailableMsg, setAiUnavailableMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedFindingId, setSelectedFindingId] = useState<string | undefined>(undefined);
  const [isSigned, setIsSigned] = useState(false);
  const [saving, setSaving] = useState(false);

  if (!booking) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <EmptyState
          title="Booking not found for pickup inspection"
          description="We could not locate this reservation in your active account. Open My Rides to select a valid booking."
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

    try {
      const resp = await analyzeDamagePhotos(
        booking.id,
        "pickup",
        vehicleType,
        photos.map((p) => ({ angle: p.angle, file: p.file }))
      );

      const mapped: ExtendedAnalysisResult[] = photos.map((p, idx) => {
        const resObj = resp.results[idx] || resp.results.find((r) => r.angle === p.angle);
        return {
          angle: p.angle,
          previewUrl: p.previewUrl,
          findings: resObj?.findings || [],
          qualityOk: resObj?.quality?.ok ?? true,
          problems: resObj?.quality?.problems || [],
        };
      });

      setAnalysisResults(mapped);
      setStep("review");
    } catch (err: unknown) {
      const mappedManual: ExtendedAnalysisResult[] = photos.map((p) => ({
        angle: p.angle,
        previewUrl: p.previewUrl,
        findings: [],
        qualityOk: !p.quality.isDark && !p.quality.isBlurred,
        problems: [
          ...(p.quality.isDark ? ["dark"] : []),
          ...(p.quality.isBlurred ? ["blur"] : []),
        ],
      }));
      setAnalysisResults(mappedManual);

      if (err instanceof ApiError && (err.status === 503 || err.code === "AI_UNAVAILABLE")) {
        setAiUnavailableMsg(
          err.message ||
            "Automated Gemini damage analysis is unavailable (503). You can verify the captured photos manually below."
        );
      } else {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Could not complete automated image analysis. You can still confirm manual photo baseline."
        );
      }
      setStep("review");
    }
  };

  const handleSignAndLockBaseline = async () => {
    setSaving(true);
    setErrorMsg(null);
    try {
      const allFindings = analysisResults.flatMap((r) => r.findings);
      await apiRequest(`/api/inspections/${booking.id}/pickup`, {
        method: "POST",
        body: JSON.stringify({ findings: allFindings }),
      });
      setIsSigned(true);
      showToast("Pickup inspection baseline saved to server.", "success");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save pickup inspection.";
      setErrorMsg(msg);
      showToast(msg, "error");
    } finally {
      setSaving(false);
    }
  };

  const totalFindingsCount = analysisResults.reduce((acc, r) => acc + r.findings.length, 0);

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
            Digital Pre-Ride Baseline • #{booking.id}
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
              Guided Pre-Ride Walkaround Capture
            </h1>
            <p className="text-sm text-[#64748B] mt-1">
              Photograph all sides of your {vehicleName} before riding. These images establish your timestamped baseline so you are never charged for existing marks.
            </p>
          </div>
          <GuidedPhotoCapture
            vehicleType={vehicleType}
            phase="pickup"
            onComplete={handleCaptureComplete}
            onCancel={() => navigate("/rides")}
          />
        </div>
      )}

      {step === "analyzing" && (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-12 text-center space-y-4 shadow-xs">
          <Loader2 size={44} className="animate-spin text-[#2563EB] mx-auto" />
          <h2 className="font-heading font-bold text-xl text-[#0F172A]">
            Running Inspection Analysis
          </h2>
          <p className="text-sm text-[#64748B] max-w-md mx-auto">
            Submitting {capturedPhotos.length} walkaround photo(s) for {vehicleName} to the inspection service...
          </p>
        </div>
      )}

      {step === "review" && (
        <div className="space-y-6">
          {aiUnavailableMsg && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-sm text-amber-900">
              <Sparkles size={18} className="shrink-0 mt-0.5 text-amber-700" />
              <div className="space-y-1">
                <p className="font-bold">AI Damage Scan Unavailable (Manual Baseline Mode)</p>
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
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
              <div>
                <h2 className="font-heading font-bold text-lg text-[#0F172A]">
                  Pickup Inspection Review
                </h2>
                <p className="text-xs text-[#64748B]">
                  {aiUnavailableMsg
                    ? `${analysisResults.length} photo(s) ready for manual confirmation.`
                    : `${totalFindingsCount} existing condition finding(s) logged across ${analysisResults.length} photo(s).`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep("capture")}
                className="px-3.5 py-2 border border-[#E2E8F0] rounded-lg text-xs font-bold text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer"
              >
                Retake Photos
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {analysisResults.map((res) => (
                <div
                  key={res.angle}
                  className="bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                      {res.angle} view
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        res.qualityOk
                          ? "bg-green-100 text-[#16A34A]"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {res.qualityOk ? "Quality OK" : `Warning: ${res.problems.join(", ")}`}
                    </span>
                  </div>

                  <BoundingBoxCanvas
                    imageUrl={res.previewUrl}
                    findings={res.findings}
                    selectedFindingId={selectedFindingId}
                    onSelectFinding={(f) => setSelectedFindingId(f.id)}
                  />

                  {res.findings.length > 0 ? (
                    <div className="space-y-2">
                      {res.findings.map((f) => (
                        <button
                          type="button"
                          key={f.id}
                          onClick={() => setSelectedFindingId(f.id)}
                          className={`w-full text-left p-2.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                            selectedFindingId === f.id
                              ? "bg-white border-[#2563EB] shadow-xs"
                              : "bg-white border-[#E2E8F0]"
                          }`}
                        >
                          <div className="flex items-center justify-between font-bold text-[#0F172A] capitalize">
                            <span>
                              {f.type.replace("_", " ")} • {f.location}
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-[#64748B]">
                              {Math.round(f.confidence * 100)}%
                            </span>
                          </div>
                          <p className="text-[#64748B] mt-0.5">{f.description}</p>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[#64748B] text-center py-2">
                      {aiUnavailableMsg
                        ? "Photo logged visually (automated AI scan offline)."
                        : "No pre-existing marks detected in this angle."}
                    </p>
                  )}
                </div>
              ))}
            </div>

            {!isSigned ? (
              <div className="pt-4 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Signing locks this inspection record to booking <strong>#{booking.id}</strong> and protects your security deposit against pre-existing wear.
                </p>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSignAndLockBaseline}
                  className="px-6 py-3 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:bg-slate-300 text-white text-sm font-bold rounded-xl transition-colors flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                >
                  {saving ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={16} />}
                  <span>Confirm & Lock Pickup Baseline</span>
                </button>
              </div>
            ) : (
              <div className="p-4 bg-green-50 border border-green-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-[#16A34A]">
                  <CheckCircle2 size={20} className="shrink-0" />
                  <div className="text-xs">
                    <p className="font-bold">Pickup Baseline Recorded</p>
                    <p className="text-green-800">Timestamped inspection evidence saved for booking #{booking.id}.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/rides")}
                  className="px-4 py-2 bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-bold rounded-lg cursor-pointer"
                >
                  Return to My Rides
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
