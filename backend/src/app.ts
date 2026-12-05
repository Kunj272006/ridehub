import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import pino from "pino";
import { config } from "./config.js";
import { DatabaseUnavailableError, getStore } from "./db/store.js";
import { authenticateOptional } from "./middleware/auth.js";
import { authRouter } from "./routes/auth.js";
import { marketplaceRouter } from "./routes/marketplace.js";
import { bookingsRouter } from "./routes/bookings.js";
import { partnerRouter } from "./routes/partner.js";
import { adminRouter } from "./routes/admin.js";
import { aiRouter } from "./routes/ai.js";
import { isAiConfigured } from "./ai/geminiClient.js";

const logger = pino({ name: "ridehub-app" });

export function createApp() {
  const app = express();

  app.set("trust proxy", 1);
  app.use(helmet({ contentSecurityPolicy: false }));

  // CORS: env-driven multi-origin whitelist, never wildcard with credentials
  const corsOptions: cors.CorsOptions = {
    origin(origin, callback) {
      if (!origin) return callback(null, true); // same-origin / server-to-server
      const normalized = origin.trim().replace(/\/+$/, "");
      if (config.allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} is not allowed by CORS policy.`));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "Idempotency-Key", "X-Requested-With"],
  };

  app.use(cors(corsOptions));
  app.options(/.*/, cors(corsOptions));

  app.use(cookieParser());
  app.use(express.json({ limit: "10mb" }));

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: config.isTest ? 2000 : 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: { code: "RATE_LIMIT_EXCEEDED", message: "Too many requests, please try again later." },
    },
  });
  app.use("/api", apiLimiter);

  // Attach authenticated user if valid session exists
  app.use("/api", authenticateOptional);

  // Health & diagnostic check
  app.get("/api/health", async (_req: Request, res: Response) => {
    const store = getStore();
    const dbHealth = await store.healthCheck();
    const aiConfigured = isAiConfigured();
    res.status(dbHealth.ok ? 200 : 503).json({
      status: dbHealth.ok ? "ok" : "degraded",
      database: dbHealth,
      ai: {
        available: aiConfigured,
        model: aiConfigured ? config.geminiModel : null,
      },
      demoMode: config.allowDemoMode,
      timestamp: new Date().toISOString(),
    });
  });

  app.use("/api/auth", authRouter);
  app.use("/api", marketplaceRouter);
  app.use("/api", bookingsRouter);
  app.use("/api/partner", partnerRouter);
  app.use("/api/admin", adminRouter);
  app.use("/api/ai", aiRouter);

  // 404 for unknown API routes
  app.use("/api", (_req: Request, res: Response) => {
    res.status(404).json({
      error: { code: "API_ROUTE_NOT_FOUND", message: "Requested API endpoint was not found." },
    });
  });

  // Global error handler
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof DatabaseUnavailableError) {
      return res.status(503).json({
        error: { code: err.code, message: err.message },
      });
    }

    const message = err instanceof Error ? err.message : "Internal server error";
    if (message.includes("not allowed by CORS")) {
      return res.status(403).json({ error: { code: "CORS_FORBIDDEN", message } });
    }
    if (message.includes("Invalid file type") || message.includes("Only JPG")) {
      return res.status(400).json({ error: { code: "INVALID_FILE", message } });
    }

    logger.error({ err: message }, "Unhandled server error");
    res.status(500).json({
      error: { code: "INTERNAL_ERROR", message: config.isProduction ? "Internal server error." : message },
    });
  });

  return app;
}

const app = createApp();
export default app;
