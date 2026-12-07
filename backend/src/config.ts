import dotenv from "dotenv";
import path from "path";
import fs from "fs";

const backendEnv = path.resolve(process.cwd(), "backend", ".env");
const currentEnv = path.resolve(process.cwd(), ".env");

if (fs.existsSync(backendEnv)) {
  dotenv.config({ path: backendEnv });
} else if (fs.existsSync(currentEnv)) {
  dotenv.config({ path: currentEnv });
} else {
  dotenv.config();
}

const nodeEnv = process.env.NODE_ENV || "development";
const isProduction = nodeEnv === "production";
const isTest = nodeEnv === "test" || process.env.VITEST === "true";

function normalizeOrigin(origin: string): string {
  return origin.trim().replace(/\/+$/, "");
}

function parseAllowedOrigins(): string[] {
  const rawList = [
    process.env.ALLOWED_ORIGINS || "",
    process.env.ALLOWED_ORIGIN || "",
    process.env.FRONTEND_URL || "",
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "",
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "",
    "https://ridehub-five.vercel.app",
    "https://ridehub-teal.vercel.app",
  ]
    .join(",")
    .split(",")
    .map(normalizeOrigin)
    .filter(Boolean);

  if (!isProduction) {
    rawList.push(
      "http://localhost:5173",
      "http://127.0.0.1:5173",
      "http://localhost:4173",
      "http://127.0.0.1:4173",
      "http://127.0.0.1:4179"
    );
  }

  return Array.from(new Set(rawList));
}

export const config = {
  nodeEnv,
  isProduction,
  isTest,
  port: parseInt(process.env.PORT || "5000", 10),
  allowedOrigins: parseAllowedOrigins(),
  mongodbUri: (process.env.MONGODB_URI || "").trim(),
  allowDevMemoryStore: !isProduction && process.env.ALLOW_DEV_MEMORY_STORE !== "false",
  sessionSecret:
    process.env.SESSION_SECRET ||
    (!isProduction ? "ridehub-dev-only-session-secret-not-for-prod" : ""),
  sessionTtlMs: parseInt(process.env.SESSION_TTL_HOURS || "72", 10) * 60 * 60 * 1000,
  otpTtlMs: 5 * 60 * 1000,
  otpCooldownMs: 30 * 1000,
  otpMaxAttempts: 5,
  allowDevOtpPreview:
    !isProduction &&
    (process.env.ALLOW_DEV_OTP_PREVIEW === "true" ||
      (!process.env.OTP_SMS_WEBHOOK_URL && process.env.ALLOW_DEV_OTP_PREVIEW !== "false")),
  allowDemoMode: !isProduction && process.env.ALLOW_DEMO_MODE === "true",
  smsWebhookUrl: (process.env.OTP_SMS_WEBHOOK_URL || "").trim(),
  paymentMode: (process.env.PAYMENT_MODE || (isProduction ? "sandbox_strict" : "sandbox")) as
    | "sandbox"
    | "sandbox_strict"
    | "razorpay",
  paymentWebhookSecret: process.env.PAYMENT_WEBHOOK_SECRET || (!isProduction ? "dev-payment-webhook-secret" : ""),
  geminiApiKey: (process.env.GEMINI_API_KEY || "").trim(),
  geminiModel: (process.env.GEMINI_MODEL || "gemini-2.5-flash").trim(),
  aiTimeoutMs: parseInt(process.env.AI_TIMEOUT_MS || "20000", 10),
  maxImages: parseInt(process.env.MAX_IMAGES || "6", 10),
  maxImageMb: parseInt(process.env.MAX_IMAGE_MB || "5", 10),
  damageConfidenceMin: parseFloat(process.env.DAMAGE_CONFIDENCE_MIN || "0.6"),
};
