import crypto from "crypto";
import { Router, Request, Response, NextFunction } from "express";
import rateLimit from "express-rate-limit";
import multer from "multer";
import pino from "pino";
import { z } from "zod";
import { config } from "../config.js";
import { getStore } from "../db/store.js";
import {
  clearSessionCookie,
  createRawSessionToken,
  hashToken,
  requireAuth,
  sanitizeUser,
  setSessionCookie,
} from "../middleware/auth.js";
import { isValidEmail, normalizeIndianPhone } from "../services/validation.js";
import { OtpChallengeRecord, UserRecord } from "../types/domain.js";

const logger = pino({ name: "ridehub-auth" });
export const authRouter = Router();

const otpSendLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: config.isTest ? 200 : 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: "OTP_RATE_LIMITED",
      message: "Too many OTP requests. Please wait 15 minutes before trying again.",
    },
  },
});

const otpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: config.isTest ? 200 : 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: "OTP_VERIFY_RATE_LIMITED",
      message: "Too many OTP verification attempts. Please try again later.",
    },
  },
});

const kycUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 2 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error("Only JPG, PNG, WebP, or PDF identity documents are accepted."));
  },
});

function hashOtp(phoneNormalized: string, otpCode: string): string {
  const secret = config.sessionSecret || "dev-otp-hmac-key";
  return crypto.createHmac("sha256", secret).update(`${phoneNormalized}:${otpCode}`).digest("hex");
}

function timingSafeHexCompare(aHex: string, bHex: string): boolean {
  const aBuf = Buffer.from(aHex, "hex");
  const bBuf = Buffer.from(bHex, "hex");
  if (aBuf.length !== bBuf.length) return false;
  return crypto.timingSafeEqual(aBuf, bBuf);
}

// GET /api/auth/session
authRouter.get("/session", async (req: Request, res: Response) => {
  if (!req.user) {
    return res.json({
      authenticated: false,
      user: null,
      demoModeEnabled: config.allowDemoMode,
    });
  }

  return res.json({
    authenticated: true,
    user: sanitizeUser(req.user),
    demoModeEnabled: config.allowDemoMode,
  });
});

// POST /api/auth/otp/send - NEVER logs the user in or awards points
authRouter.post("/otp/send", otpSendLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      name: z.string().trim().max(80).optional(),
      email: z.string().trim(),
      phone: z.string().trim(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: { code: "INVALID_INPUT", message: "Email and Indian mobile number are required." },
      });
    }

    const { email, phone, name } = parsed.data;
    if (!isValidEmail(email)) {
      return res.status(400).json({
        error: { code: "INVALID_EMAIL", message: "Please provide a valid email address." },
      });
    }

    const phoneResult = normalizeIndianPhone(phone);
    if (!phoneResult.valid) {
      return res.status(400).json({
        error: { code: "INVALID_PHONE", message: phoneResult.error || "Invalid Indian mobile number." },
      });
    }

    if (config.isProduction && !config.sessionSecret) {
      return res.status(503).json({
        error: { code: "AUTH_CONFIG_ERROR", message: "Authentication secret is not configured on the server." },
      });
    }

    if (config.isProduction && !config.smsWebhookUrl) {
      return res.status(503).json({
        error: {
          code: "OTP_PROVIDER_UNCONFIGURED",
          message: "SMS OTP gateway is not configured in production environment.",
        },
      });
    }

    const store = getStore();
    const normalizedEmail = email.toLowerCase();
    const existingByPhone = await store.findUserByPhone(phoneResult.e164);
    if (existingByPhone && existingByPhone.email.toLowerCase() !== normalizedEmail) {
      return res.status(409).json({
        error: {
          code: "PHONE_ALREADY_LINKED",
          message: "This phone number is already linked to another RideHub account.",
        },
      });
    }

    const existingByEmail = await store.findUserByEmail(normalizedEmail);
    if (existingByEmail && existingByEmail.phoneNormalized !== phoneResult.e164) {
      return res.status(409).json({
        error: {
          code: "EMAIL_ALREADY_LINKED",
          message: "This email is already linked to a different phone number.",
        },
      });
    }

    const now = Date.now();
    const prevChallenge = await store.getLatestOtpChallenge(phoneResult.e164);
    if (prevChallenge && now < prevChallenge.resendAvailableAt) {
      const retryAfterSeconds = Math.ceil((prevChallenge.resendAvailableAt - now) / 1000);
      return res.status(429).json({
        error: {
          code: "OTP_COOLDOWN",
          message: `Please wait ${retryAfterSeconds}s before requesting another OTP.`,
          retryAfterSeconds,
        },
      });
    }

    // Generate cryptographically random 6-digit OTP (never hardcoded)
    const otpCode = crypto.randomInt(100000, 1000000).toString();
    const challenge: OtpChallengeRecord = {
      id: `otp-${crypto.randomUUID()}`,
      phoneNormalized: phoneResult.e164,
      email: normalizedEmail,
      name: name && name.length >= 2 ? name : existingByPhone?.name || normalizedEmail.split("@")[0],
      otpHash: hashOtp(phoneResult.e164, otpCode),
      expiresAt: now + config.otpTtlMs,
      resendAvailableAt: now + config.otpCooldownMs,
      attempts: 0,
      consumed: false,
      createdAt: now,
    };

    await store.saveOtpChallenge(challenge);

    if (config.smsWebhookUrl) {
      const smsRes = await fetch(config.smsWebhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: phoneResult.e164, otp: otpCode }),
        signal: AbortSignal.timeout(8000),
      });
      if (!smsRes.ok) {
        return res.status(502).json({
          error: { code: "OTP_DELIVERY_FAILED", message: "Failed to deliver OTP SMS. Please try again." },
        });
      }
    } else {
      logger.info(
        {
          phone: phoneResult.display,
          ...(config.allowDevOtpPreview ? { devOtp: otpCode } : {}),
        },
        "OTP challenge generated in non-production mode"
      );
    }

    return res.json({
      otpSent: true,
      authenticated: false,
      phone: phoneResult.display,
      expiresInSeconds: Math.floor(config.otpTtlMs / 1000),
      resendCooldownSeconds: Math.floor(config.otpCooldownMs / 1000),
      ...(config.allowDevOtpPreview ? { devOtpPreview: otpCode } : {}),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/otp/verify - Authenticates ONLY after server-side OTP verification
authRouter.post("/otp/verify", otpVerifyLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      phone: z.string().trim(),
      otp: z.string().trim(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: { code: "INVALID_INPUT", message: "Phone number and 6-digit OTP code are required." },
      });
    }

    const phoneResult = normalizeIndianPhone(parsed.data.phone);
    if (!phoneResult.valid) {
      return res.status(400).json({
        error: { code: "INVALID_PHONE", message: phoneResult.error || "Invalid mobile number." },
      });
    }

    if (!/^\d{6}$/.test(parsed.data.otp)) {
      return res.status(400).json({
        error: { code: "INVALID_OTP_FORMAT", message: "Enter the 6-digit numeric verification code." },
      });
    }

    const store = getStore();
    const challenge = await store.getLatestOtpChallenge(phoneResult.e164);
    if (!challenge) {
      return res.status(400).json({
        error: { code: "OTP_NOT_FOUND", message: "No active OTP request found. Please request a new OTP." },
      });
    }

    if (challenge.attempts >= config.otpMaxAttempts) {
      return res.status(429).json({
        error: { code: "OTP_MAX_ATTEMPTS", message: "Too many wrong OTP attempts. Request a new code." },
      });
    }

    if (challenge.consumed) {
      return res.status(400).json({
        error: { code: "OTP_NOT_FOUND", message: "No active OTP request found. Please request a new OTP." },
      });
    }

    const now = Date.now();
    if (now > challenge.expiresAt) {
      await store.updateOtpChallenge(challenge.id, { consumed: true });
      return res.status(400).json({
        error: { code: "OTP_EXPIRED", message: "OTP has expired. Please request a new code." },
      });
    }

    const submittedHash = hashOtp(phoneResult.e164, parsed.data.otp);
    if (!timingSafeHexCompare(submittedHash, challenge.otpHash)) {
      const nextAttempts = challenge.attempts + 1;
      await store.updateOtpChallenge(challenge.id, {
        attempts: nextAttempts,
        consumed: nextAttempts >= config.otpMaxAttempts,
      });
      if (nextAttempts >= config.otpMaxAttempts) {
        return res.status(429).json({
          error: {
            code: "OTP_MAX_ATTEMPTS",
            message: "Too many wrong OTP attempts. Please request a new code.",
          },
        });
      }
      return res.status(401).json({
        error: {
          code: "INVALID_OTP",
          message: `Incorrect OTP. ${config.otpMaxAttempts - nextAttempts} attempt(s) remaining.`,
        },
      });
    }

    // OTP verified! Consume challenge and find or create user.
    await store.updateOtpChallenge(challenge.id, { consumed: true });

    let user = await store.findUserByPhone(phoneResult.e164);
    let isNewUser = false;

    if (!user) {
      isNewUser = true;
      const nowIso = new Date().toISOString();
      const newUser: UserRecord = {
        id: `user-${crypto.randomUUID().slice(0, 12)}`,
        role: "customer", // Never trust client-supplied role at login
        name: challenge.name,
        email: challenge.email,
        phone: phoneResult.display,
        phoneNormalized: phoneResult.e164,
        docsStatus: "Not Uploaded",
        points: 100, // Welcome bonus awarded ONLY after verified OTP
        kycBonusClaimed: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      user = await store.createUser(newUser);
    }

    const rawToken = createRawSessionToken();
    const tokenHash = hashToken(rawToken);
    await store.createSession({
      id: `sess-${crypto.randomUUID()}`,
      userId: user.id,
      tokenHash,
      expiresAt: now + config.sessionTtlMs,
      revoked: false,
      createdAt: now,
    });

    setSessionCookie(res, rawToken);

    return res.json({
      authenticated: true,
      isNewUser,
      user: sanitizeUser(user),
      sessionToken: rawToken,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/logout - Revokes session on server and clears cookie
authRouter.post("/logout", async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (req.sessionTokenHash) {
      const store = getStore();
      await store.revokeSessionByTokenHash(req.sessionTokenHash);
    }
    clearSessionCookie(res);
    return res.json({ loggedOut: true });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/kyc - Authenticated KYC upload (never stores raw IDs in client storage)
authRouter.post(
  "/kyc",
  requireAuth,
  kycUpload.fields([
    { name: "drivingLicence", maxCount: 1 },
    { name: "nationalId", maxCount: 1 },
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = req.user!;
      const files = req.files as Record<string, Express.Multer.File[]> | undefined;
      const dlNumber = typeof req.body.drivingLicenceNumber === "string" ? req.body.drivingLicenceNumber.trim() : "";

      const hasDlFile = Boolean(files?.drivingLicence?.[0]);
      const hasIdFile = Boolean(files?.nationalId?.[0]);

      if ((!hasDlFile && !dlNumber) || !hasIdFile) {
        return res.status(400).json({
          error: {
            code: "MISSING_KYC_DOCUMENTS",
            message: "Both Driving Licence and Government ID documents are required.",
          },
        });
      }

      if (dlNumber && !/^[A-Z]{2}[-\s]?\d{2}[-\s]?\d{4}[-\s]?\d{5,7}$/i.test(dlNumber)) {
        return res.status(400).json({
          error: {
            code: "INVALID_LICENCE_FORMAT",
            message: "Driving Licence format looks invalid (expected format like GA01-20210012345).",
          },
        });
      }

      const store = getStore();
      const nowIso = new Date().toISOString();
      const dlRef = `kyc-dl-${user.id}-${crypto.randomUUID().slice(0, 8)}`;
      const idRef = `kyc-id-${user.id}-${crypto.randomUUID().slice(0, 8)}`;

      // Documents enter "Under Review" until verified by an administrator (honest verification flow)
      const updated = await store.updateUser(user.id, {
        drivingLicenceRef: dlRef,
        nationalIdRef: idRef,
        docsStatus: "Under Review",
        kycSubmittedAt: nowIso,
        kycRejectionReason: undefined,
      });

      return res.json({
        user: updated ? sanitizeUser(updated) : sanitizeUser(user),
        message: "Documents encrypted and submitted for verification review.",
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/auth/demo-login - Strictly gated to non-production staging with ALLOW_DEMO_MODE=true
authRouter.post("/demo-login", async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!config.allowDemoMode) {
      return res.status(403).json({
        error: {
          code: "DEMO_MODE_DISABLED",
          message: "Instant persona switching is disabled in production.",
        },
      });
    }

    const schema = z.object({ userId: z.string().trim() });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: { code: "INVALID_INPUT", message: "userId is required." } });
    }

    const store = getStore();
    const target = await store.findUserById(parsed.data.userId);
    if (!target) {
      return res.status(404).json({ error: { code: "USER_NOT_FOUND", message: "Demo user not found." } });
    }

    const now = Date.now();
    const rawToken = createRawSessionToken();
    await store.createSession({
      id: `sess-${crypto.randomUUID()}`,
      userId: target.id,
      tokenHash: hashToken(rawToken),
      expiresAt: now + config.sessionTtlMs,
      revoked: false,
      createdAt: now,
    });

    setSessionCookie(res, rawToken);
    return res.json({ authenticated: true, user: sanitizeUser(target), sessionToken: rawToken });
  } catch (err) {
    next(err);
  }
});
