import { Router, Request, Response, NextFunction } from "express";
import multer from "multer";
import pino from "pino";
import { z } from "zod";
import { config } from "../config.js";
import { getStore } from "../db/store.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { AiUnavailableError, callGeminiJson, isAiConfigured, streamGeminiAssistant } from "../ai/geminiClient.js";
import { DAMAGE_ANALYZE_SYSTEM_PROMPT } from "../ai/prompts/damageAnalyzePrompt.js";
import { DAMAGE_COMPARE_SYSTEM_PROMPT } from "../ai/prompts/damageComparePrompt.js";
import { INSIGHTS_SYSTEM_PROMPT } from "../ai/prompts/insightsPrompt.js";
import { ASSISTANT_SYSTEM_PROMPT } from "../ai/prompts/assistantPrompt.js";
import { DamageAnalyzeResponse, DamageComparisonResult, ShopkeeperInsight } from "../types/ai.js";

const logger = pino({ name: "ridehub-ai-routes" });
export const aiRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.maxImageMb * 1024 * 1024, files: config.maxImages },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) cb(null, true);
    else cb(new Error("Invalid file type. Only JPEG, PNG, and WebP images are allowed."));
  },
});

function handleAiError(err: unknown, res: Response, next: NextFunction) {
  if (err instanceof AiUnavailableError) {
    return res.status(err.statusCode).json({
      error: { code: err.code, message: err.message },
      available: false,
    });
  }
  next(err);
}

// POST /api/ai/insights - Partner/Admin only, computed from real DB shop data
aiRouter.post("/insights", requireRole("partner", "admin"), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const store = getStore();
    const shop =
      req.user!.role === "admin" && typeof req.body?.shopId === "string"
        ? await store.findShopById(req.body.shopId)
        : await store.findShopByOwner(req.user!.id);

    if (!shop) {
      return res.status(404).json({ error: { code: "SHOP_NOT_FOUND", message: "Partner shop not found." } });
    }

    const [allVehicles, shopBookings] = await Promise.all([
      store.listVehicles(),
      store.listBookings({ shopId: shop.id }),
    ]);

    const shopVehicles = allVehicles.filter((v) => v.shopId === shop.id);
    const activeCount = shopBookings.filter((b) => b.status === "active").length;
    const totalRevenue = shopBookings
      .filter((b) => ["confirmed", "active", "completed"].includes(b.status))
      .reduce((acc, b) => acc + Math.max(0, b.total - b.deposit), 0);
    const occupancyPercent = shopVehicles.length > 0 ? Math.round((activeCount / shopVehicles.length) * 100) : 0;

    const aggregates = {
      shopName: shop.name,
      city: shop.city,
      area: shop.area,
      totalFleetCount: shopVehicles.length,
      fleetModels: shopVehicles.map((v) => ({
        model: v.model,
        type: v.type,
        pricePerHour: v.pricePerHour,
        pricePerDay: v.pricePerDay,
        available: v.available,
        maintenanceMode: v.maintenanceMode,
      })),
      activeRentals: activeCount,
      totalBookingsCount: shopBookings.length,
      totalRevenueInr: totalRevenue,
      occupancyPercent,
    };

    const { data, model } = await callGeminiJson<ShopkeeperInsight[]>({
      prompt: `Generate 2-3 concise operational insights ONLY for the vehicles and metrics in this JSON (never mention vehicles not listed here): ${JSON.stringify(aggregates)}`,
      systemInstruction: INSIGHTS_SYSTEM_PROMPT,
      temperature: 0.2,
    });

    res.json({ insights: data, model, available: true, aggregates });
  } catch (err) {
    handleAiError(err, res, next);
  }
});

// POST /api/ai/price-recommend - Partner/Admin only, real fleet & occupancy pricing recommendations
aiRouter.post("/price-recommend", requireRole("partner", "admin"), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      vehicleId: z.string().optional(),
      shopId: z.string().optional(),
    });
    const parsed = schema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({ error: { code: "INVALID_INPUT", message: "Invalid pricing recommendation payload." } });
    }

    const store = getStore();
    const shop =
      req.user!.role === "admin" && parsed.data.shopId
        ? await store.findShopById(parsed.data.shopId)
        : await store.findShopByOwner(req.user!.id);

    if (!shop) {
      return res.status(404).json({ error: { code: "SHOP_NOT_FOUND", message: "Partner shop not found." } });
    }

    const [allVehicles, shopBookings] = await Promise.all([
      store.listVehicles(),
      store.listBookings({ shopId: shop.id }),
    ]);

    const shopVehicles = allVehicles.filter(
      (v) => v.shopId === shop.id && (!parsed.data.vehicleId || v.id === parsed.data.vehicleId)
    );
    if (shopVehicles.length === 0) {
      return res.status(404).json({ error: { code: "NO_VEHICLES", message: "No vehicles found in your fleet to analyze." } });
    }

    const payload = shopVehicles.map((v) => ({
      vehicleId: v.id,
      model: v.model,
      type: v.type,
      currentPricePerHour: v.pricePerHour,
      currentPricePerDay: v.pricePerDay,
      totalTrips: v.totalTrips,
      recentBookings: shopBookings.filter((b) => b.vehicleId === v.id).length,
      city: shop.city,
      area: shop.area,
    }));

    const { data, model } = await callGeminiJson<
      Array<{
        vehicleId: string;
        model: string;
        suggestedDailyRate: number;
        suggestedHourlyRate: number;
        reasonTag: string;
        rationale: string;
      }>
    >({
      prompt: `Recommend realistic Indian self-drive pricing adjustments for ONLY these vehicles based strictly on their current rates and booking counts. Return a JSON array with keys: vehicleId, model, suggestedDailyRate, suggestedHourlyRate, reasonTag, rationale. Data: ${JSON.stringify(payload)}`,
      systemInstruction:
        "You are a RideHub dynamic pricing analyst. Output valid JSON array only. Base all figures on the input rates and keep adjustments within +/- 25%.",
      temperature: 0.2,
    });

    res.json({ recommendations: data, model, available: true });
  } catch (err) {
    handleAiError(err, res, next);
  }
});

// POST /api/ai/analyze-reviews - Partner/Admin only, analyzes actual DB reviews for partner's shop
aiRouter.post("/analyze-reviews", requireRole("partner", "admin"), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const store = getStore();
    const shop =
      req.user!.role === "admin" && typeof req.body?.shopId === "string"
        ? await store.findShopById(req.body.shopId)
        : await store.findShopByOwner(req.user!.id);

    if (!shop) {
      return res.status(404).json({ error: { code: "SHOP_NOT_FOUND", message: "Partner shop not found." } });
    }

    if (!shop.reviews || shop.reviews.length === 0) {
      return res.json({
        available: true,
        reviewCount: 0,
        summary: "No customer reviews have been submitted for this hub yet.",
        strengths: [],
        improvements: [],
      });
    }

    const { data, model } = await callGeminiJson<{
      sentiment: string;
      summary: string;
      strengths: string[];
      improvements: string[];
    }>({
      prompt: `Analyze these verified customer reviews for ${shop.name} (${shop.city}) and return JSON with keys sentiment, summary, strengths (array), improvements (array): ${JSON.stringify(shop.reviews)}`,
      systemInstruction:
        "You are a RideHub trust & quality analyst. Do not invent reviews or statistics outside the provided review list. Return JSON only.",
      temperature: 0.2,
    });

    res.json({ ...data, reviewCount: shop.reviews.length, model, available: true });
  } catch (err) {
    handleAiError(err, res, next);
  }
});

// POST /api/ai/assist - Streaming SSE endpoint with honest error handling
aiRouter.post("/assist", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      prompt: z.string().trim().min(1).max(1000),
      history: z.array(z.object({ role: z.string(), text: z.string() })).max(20).optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: { code: "INVALID_PROMPT", message: "A non-empty question is required." } });
    }

    if (!isAiConfigured()) {
      return res.status(503).json({
        error: {
          code: "AI_UNAVAILABLE",
          message: "RideHub AI Assistant is currently unavailable because GEMINI_API_KEY is not configured.",
        },
        available: false,
      });
    }

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    try {
      for await (const chunk of streamGeminiAssistant(
        parsed.data.prompt,
        parsed.data.history || [],
        ASSISTANT_SYSTEM_PROMPT
      )) {
        res.write(`data: ${JSON.stringify({ text: chunk })}\n\n`);
      }
      res.write("data: [DONE]\n\n");
      res.end();
    } catch (streamErr: unknown) {
      const message = streamErr instanceof Error ? streamErr.message : "AI assistant stream interrupted.";
      res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
      res.write("data: [DONE]\n\n");
      res.end();
    }
  } catch (err) {
    handleAiError(err, res, next);
  }
});

// POST /api/ai/damage/analyze - Authenticated user only
aiRouter.post(
  "/damage/analyze",
  requireAuth,
  upload.array("images", config.maxImages),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const schema = z.object({
        bookingId: z.string().min(1),
        phase: z.enum(["pickup", "return"]),
        vehicleType: z.string().min(1),
        angles: z.union([z.string(), z.array(z.string())]),
      });

      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: { code: "BAD_REQUEST", message: "Invalid damage analysis payload." } });
      }

      const files = (req.files as Express.Multer.File[]) || [];
      if (files.length === 0) {
        return res.status(400).json({ error: { code: "IMAGES_REQUIRED", message: "At least one inspection photo is required." } });
      }

      const anglesList = Array.isArray(parsed.data.angles) ? parsed.data.angles : [parsed.data.angles];
      logger.info({ bookingId: parsed.data.bookingId, phase: parsed.data.phase, imageCount: files.length }, "Analyzing vehicle inspection images");

      const { data, model } = await callGeminiJson<DamageAnalyzeResponse>({
        prompt: `Analyze the uploaded ${parsed.data.vehicleType} images for ${parsed.data.phase} inspection (bookingId: ${parsed.data.bookingId}). Angles: ${anglesList.join(", ")}. Return structured damage analysis JSON matching DamageAnalyzeResponse.`,
        systemInstruction: DAMAGE_ANALYZE_SYSTEM_PROMPT,
        images: files.map((f) => ({ buffer: f.buffer, mimeType: f.mimetype })),
        temperature: 0.1,
      });

      res.json({ ...data, model });
    } catch (err) {
      handleAiError(err, res, next);
    }
  }
);

// POST /api/ai/damage/compare - Authenticated user only
aiRouter.post("/damage/compare", requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      bookingId: z.string().min(1),
      pickupFindings: z.array(z.any()),
      returnFindings: z.array(z.any()),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: { code: "BAD_REQUEST", message: "Invalid damage comparison payload." } });
    }

    const { data, model } = await callGeminiJson<DamageComparisonResult>({
      prompt: `Compare pickup findings (${JSON.stringify(parsed.data.pickupFindings)}) with return findings (${JSON.stringify(parsed.data.returnFindings)}). Identify new damage only.`,
      systemInstruction: DAMAGE_COMPARE_SYSTEM_PROMPT,
      temperature: 0.1,
    });

    res.json({ ...data, model });
  } catch (err) {
    handleAiError(err, res, next);
  }
});

// POST /api/ai/licence/extract - Authenticated user only, no fake mock holder data
aiRouter.post(
  "/licence/extract",
  requireAuth,
  upload.single("licenceImage"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: { code: "IMAGE_REQUIRED", message: "Driving licence image is required." } });
      }
      const { data, model } = await callGeminiJson<{
        maskedLicenceNumber: string;
        holderName: string;
        validUntil: string;
        vehicleCategoriesAllowed: string[];
      }>({
        prompt:
          "Extract driving licence summary fields from this image and mask the middle digits of the licence number. Return JSON with maskedLicenceNumber, holderName, validUntil, vehicleCategoriesAllowed.",
        systemInstruction: "Extract only visible driving licence metadata accurately; mask sensitive middle digits.",
        images: [{ buffer: req.file.buffer, mimeType: req.file.mimetype }],
        temperature: 0.1,
      });
      res.json({ ...data, model });
    } catch (err) {
      handleAiError(err, res, next);
    }
  }
);
