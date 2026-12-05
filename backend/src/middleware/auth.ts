import crypto from "crypto";
import { Request, Response, NextFunction } from "express";
import { config } from "../config.js";
import { getStore } from "../db/store.js";
import { Role, UserRecord } from "../types/domain.js";

export const SESSION_COOKIE_NAME = "ridehub_session";

declare global {
  namespace Express {
    interface Request {
      user?: UserRecord;
      sessionTokenHash?: string;
    }
  }
}

export function hashToken(rawToken: string): string {
  const secret = config.sessionSecret || "fallback-non-prod-hash-key";
  return crypto.createHmac("sha256", secret).update(rawToken).digest("hex");
}

export function createRawSessionToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export function extractSessionToken(req: Request): string | null {
  const cookieToken = req.cookies?.[SESSION_COOKIE_NAME];
  if (typeof cookieToken === "string" && cookieToken.length > 0) {
    return cookieToken;
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }
  return null;
}

export function setSessionCookie(res: Response, rawToken: string): void {
  res.cookie(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: config.sessionTtlMs,
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: "lax",
    path: "/",
  });
}

export function sanitizeUser(user: UserRecord) {
  return {
    id: user.id,
    role: user.role,
    name: user.name,
    email: user.email,
    phone: user.phone,
    docsStatus: user.docsStatus,
    points: user.points,
    avatarUrl: user.avatarUrl,
    kycSubmittedAt: user.kycSubmittedAt,
    kycReviewedAt: user.kycReviewedAt,
    kycRejectionReason: user.kycRejectionReason,
    kycBonusClaimed: Boolean(user.kycBonusClaimed),
    hasDrivingLicence: Boolean(user.drivingLicenceRef),
    hasNationalId: Boolean(user.nationalIdRef),
  };
}

export async function authenticateOptional(req: Request, _res: Response, next: NextFunction) {
  try {
    const rawToken = extractSessionToken(req);
    if (!rawToken) return next();

    if (config.isProduction && !config.sessionSecret) {
      return next();
    }

    const tokenHash = hashToken(rawToken);
    const store = getStore();
    const session = await store.findSessionByTokenHash(tokenHash);
    if (!session || session.revoked || session.expiresAt <= Date.now()) {
      return next();
    }

    const user = await store.findUserById(session.userId);
    if (!user) return next();

    req.user = user;
    req.sessionTokenHash = tokenHash;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({
      error: {
        code: "UNAUTHENTICATED",
        message: "Authentication required. Please sign in and verify OTP.",
      },
    });
  }
  next();
}

export function requireRole(...allowedRoles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        error: {
          code: "UNAUTHENTICATED",
          message: "Authentication required.",
        },
      });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: {
          code: "FORBIDDEN",
          message: `Access denied. Requires role: ${allowedRoles.join(" or ")}.`,
        },
      });
    }
    next();
  };
}
