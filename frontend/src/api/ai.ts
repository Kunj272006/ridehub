import {
  DamageAnalyzeResponse,
  DamageComparisonResult,
  ShopkeeperInsight,
  DamageFinding,
  ImageAngle,
} from "../types/ai";
import { apiRequest, apiUrl, ApiError } from "./client";

export interface HealthResponse {
  status: "ok" | "degraded";
  database: { ok: boolean; dataSource: string; detail?: string };
  ai: { available: boolean; model: string | null };
  demoMode: boolean;
  timestamp: string;
}

export async function fetchHealth(): Promise<HealthResponse> {
  return apiRequest<HealthResponse>("/api/health");
}

export async function analyzeDamagePhotos(
  bookingId: string,
  phase: "pickup" | "return",
  vehicleType: string,
  images: Array<{ angle: ImageAngle; file: File }>
): Promise<DamageAnalyzeResponse & { model?: string }> {
  const formData = new FormData();
  formData.append("bookingId", bookingId);
  formData.append("phase", phase);
  formData.append("vehicleType", vehicleType);

  images.forEach((item) => {
    formData.append("images", item.file);
    formData.append("angles", item.angle);
  });

  return apiRequest<DamageAnalyzeResponse & { model?: string }>("/api/ai/damage/analyze", {
    method: "POST",
    body: formData,
  });
}

export async function compareDamageFindings(
  bookingId: string,
  pickupFindings: DamageFinding[],
  returnFindings: DamageFinding[]
): Promise<DamageComparisonResult & { model?: string }> {
  return apiRequest<DamageComparisonResult & { model?: string }>("/api/ai/damage/compare", {
    method: "POST",
    body: JSON.stringify({ bookingId, pickupFindings, returnFindings }),
  });
}

export async function fetchAiInsights(shopId?: string): Promise<{
  insights: ShopkeeperInsight[];
  model: string;
  available: boolean;
}> {
  return apiRequest("/api/ai/insights", {
    method: "POST",
    body: JSON.stringify({ shopId }),
  });
}

export interface PriceRecommendation {
  vehicleId: string;
  model: string;
  suggestedDailyRate: number;
  suggestedHourlyRate: number;
  reasonTag: string;
  rationale: string;
}

export async function fetchAiPriceRecommendations(vehicleId?: string): Promise<{
  recommendations: PriceRecommendation[];
  model: string;
  available: boolean;
}> {
  return apiRequest("/api/ai/price-recommend", {
    method: "POST",
    body: JSON.stringify({ vehicleId }),
  });
}

export async function fetchAiReviewAnalysis(): Promise<{
  available: boolean;
  reviewCount: number;
  sentiment?: string;
  summary: string;
  strengths: string[];
  improvements: string[];
  model?: string;
}> {
  return apiRequest("/api/ai/analyze-reviews", {
    method: "POST",
    body: JSON.stringify({}),
  });
}

export async function streamAssistantReply(
  prompt: string,
  history: Array<{ role: string; text: string }>,
  onChunk: (chunk: string) => void,
  signal?: AbortSignal
): Promise<void> {
  let res: Response;
  try {
    res = await fetch(apiUrl("/api/ai/assist"), {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, history }),
      signal,
    });
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw err;
    }
    throw new ApiError(0, "NETWORK_ERROR", "Unable to connect to the RideHub AI assistant.");
  }

  if (!res.ok) {
    const errPayload = await res.json().catch(() => null);
    throw new ApiError(
      res.status,
      errPayload?.error?.code || "AI_UNAVAILABLE",
      errPayload?.error?.message || "RideHub AI Assistant is currently unavailable."
    );
  }

  if (!res.body) {
    throw new ApiError(503, "AI_UNAVAILABLE", "AI streaming body was empty.");
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";

    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;
      const dataStr = line.slice(6).trim();
      if (dataStr === "[DONE]") return;
      try {
        const parsed = JSON.parse(dataStr);
        if (parsed.error) {
          throw new ApiError(503, "AI_STREAM_ERROR", parsed.error);
        }
        if (parsed.text) {
          onChunk(parsed.text);
        }
      } catch (e) {
        if (e instanceof ApiError) throw e;
      }
    }
  }
}
