import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { getStore } from "../db/store.js";
import { requireRole, sanitizeUser } from "../middleware/auth.js";

export const adminRouter = Router();

adminRouter.use(requireRole("admin"));

// GET /api/admin/overview
adminRouter.get("/overview", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const store = getStore();
    const [users, shops, vehicles, bookings] = await Promise.all([
      store.listUsers(),
      store.listShops(),
      store.listVehicles(),
      store.listBookings(),
    ]);

    res.json({
      stats: {
        totalUsers: users.length,
        pendingKyc: users.filter((u) => u.docsStatus === "Under Review").length,
        totalShops: shops.length,
        pendingPartners: shops.filter((s) => s.verifiedStatus === "pending").length,
        totalVehicles: vehicles.length,
        totalBookings: bookings.length,
      },
      users: users.map(sanitizeUser),
      shops,
      bookings,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/kyc/:userId/review
adminRouter.post("/kyc/:userId/review", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      status: z.enum(["Verified", "Rejected"]),
      reason: z.string().trim().max(300).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: { code: "INVALID_REVIEW", message: "Provide status Verified or Rejected." } });
    }

    const store = getStore();
    const target = await store.findUserById(String(req.params.userId));
    if (!target) return res.status(404).json({ error: { code: "USER_NOT_FOUND", message: "User not found." } });

    const awardBonus = parsed.data.status === "Verified" && !target.kycBonusClaimed;
    const updated = await store.updateUser(target.id, {
      docsStatus: parsed.data.status,
      kycReviewedAt: new Date().toISOString(),
      kycRejectionReason: parsed.data.status === "Rejected" ? parsed.data.reason || "Document unreadable" : undefined,
      kycBonusClaimed: target.kycBonusClaimed || awardBonus,
      points: awardBonus ? target.points + 150 : target.points,
    });

    res.json({ user: updated ? sanitizeUser(updated) : null });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/partners/:shopId/verify
adminRouter.post("/partners/:shopId/verify", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      verifiedStatus: z.enum(["verified", "suspended"]),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: { code: "INVALID_STATUS", message: "Invalid partner verification status." } });
    }

    const store = getStore();
    const shop = await store.findShopById(String(req.params.shopId));
    if (!shop) return res.status(404).json({ error: { code: "SHOP_NOT_FOUND", message: "Partner shop not found." } });

    const updatedShop = await store.updateShop(shop.id, {
      verifiedStatus: parsed.data.verifiedStatus,
    });

    if (parsed.data.verifiedStatus === "verified") {
      await store.updateUser(shop.ownerId, { role: "partner" });
    }

    res.json({ shop: updatedShop });
  } catch (err) {
    next(err);
  }
});
