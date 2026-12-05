import { Router, Request, Response, NextFunction } from "express";
import { getStore } from "../db/store.js";
import { calculateHaversineKm, validateSchedule } from "../services/validation.js";

export const marketplaceRouter = Router();

const KNOWN_CITIES = ["goa", "bengaluru", "bangalore", "dehradun", "mussoorie"];

function extractCityToken(locationText: string): string | null {
  const lower = locationText.toLowerCase();
  for (const city of KNOWN_CITIES) {
    if (lower.includes(city)) {
      return city === "bangalore" ? "bengaluru" : city;
    }
  }
  // Also infer city from Goa localities
  const goaLocalities = ["panaji", "panjim", "calangute", "baga", "candolim", "anjuna", "vagator", "dabolim", "mopa", "margao", "madgaon", "vasco", "arambol"];
  if (goaLocalities.some((loc) => lower.includes(loc))) return "goa";
  const blrLocalities = ["indiranagar", "koramangala", "whitefield", "hsr", "mg road"];
  if (blrLocalities.some((loc) => lower.includes(loc))) return "bengaluru";
  const ddnLocalities = ["rajpur", "sahastradhara", "clock tower", "isbt", "rishikesh"];
  if (ddnLocalities.some((loc) => lower.includes(loc))) return "dehradun";
  return null;
}

function matchesLocationText(shop: { city: string; area: string; locality: string; address: string; name: string }, rawLocation: string): boolean {
  const loc = rawLocation.trim().toLowerCase();
  if (!loc || loc === "all" || loc === "all cities") return true;

  const targetCity = extractCityToken(loc);
  if (targetCity && shop.city.toLowerCase() !== targetCity) {
    return false; // Strict city isolation: Panaji/Goa search must NEVER include Bengaluru hubs
  }

  // Strip generic words like "hub", "beach", "central", "airport" for area matching
  const tokens = loc
    .replace(/[,()]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !["hub", "central", "road", "near", "city", "area"].includes(t));

  if (tokens.length === 0) return true;

  const haystack = `${shop.city} ${shop.area} ${shop.locality} ${shop.address} ${shop.name}`.toLowerCase();
  // Match if city matches directly or any non-city locality token matches
  const nonCityTokens = tokens.filter((t) => t !== targetCity);
  if (nonCityTokens.length === 0 && targetCity) {
    return shop.city.toLowerCase() === targetCity;
  }

  // If user selected e.g. "Calangute, Goa" or "Calangute Beach Hub", match Calangute shops OR same city if searching city-wide
  const areaMatched = nonCityTokens.some((token) => haystack.includes(token));
  return areaMatched || (Boolean(targetCity) && loc.includes(`${targetCity}`) && nonCityTokens.length <= 1 && haystack.includes(nonCityTokens[0] || ""));
}

// GET /api/shops
marketplaceRouter.get("/shops", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const store = getStore();
    const shops = await store.listShops();
    const vehicles = await store.listVehicles();
    const location = typeof req.query.location === "string" ? req.query.location : "";
    const lat = typeof req.query.lat === "string" ? parseFloat(req.query.lat) : NaN;
    const lng = typeof req.query.lng === "string" ? parseFloat(req.query.lng) : NaN;

    const filtered = shops
      .filter((s) => s.verifiedStatus === "verified")
      .filter((s) => matchesLocationText(s, location))
      .map((s) => {
        const computedDistance =
          !Number.isNaN(lat) && !Number.isNaN(lng) ? calculateHaversineKm(lat, lng, s.lat, s.lng) : null;
        const shopVehicles = vehicles.filter((v) => v.shopId === s.id);
        return {
          ...s,
          distanceKm: computedDistance,
          vehicleCount: shopVehicles.length,
          availableCount: shopVehicles.filter((v) => v.available && !v.maintenanceMode).length,
        };
      });

    res.json({ shops: filtered, dataSource: store.dataSource });
  } catch (err) {
    next(err);
  }
});

// GET /api/shops/:id
marketplaceRouter.get("/shops/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const store = getStore();
    const shop = await store.findShopById(String(req.params.id));
    if (!shop) {
      return res.status(404).json({ error: { code: "SHOP_NOT_FOUND", message: "Garage hub not found." } });
    }
    const vehicles = (await store.listVehicles()).filter((v) => v.shopId === shop.id);
    res.json({ shop, vehicles, dataSource: store.dataSource });
  } catch (err) {
    next(err);
  }
});

// GET /api/vehicles
marketplaceRouter.get("/vehicles", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const store = getStore();
    const [allVehicles, allShops, allBookings] = await Promise.all([
      store.listVehicles(),
      store.listShops(),
      store.listBookings(),
    ]);

    const type = typeof req.query.type === "string" ? req.query.type.toLowerCase() : "all";
    const q = typeof req.query.q === "string" ? req.query.q.trim().toLowerCase() : "";
    const location = typeof req.query.location === "string" ? req.query.location.trim() : "";
    const shopId = typeof req.query.shopId === "string" ? req.query.shopId.trim() : "";
    const fuel = typeof req.query.fuel === "string" ? req.query.fuel.trim().toLowerCase() : "all";
    const transmission = typeof req.query.transmission === "string" ? req.query.transmission.trim().toLowerCase() : "all";
    const hubxOnly = req.query.hubxOnly === "true";
    const availableOnly = req.query.availableOnly === "true";
    const minTrust = typeof req.query.minTrust === "string" ? parseFloat(req.query.minTrust) : 0;
    const maxPrice = typeof req.query.maxPrice === "string" ? parseFloat(req.query.maxPrice) : Number.MAX_SAFE_INTEGER;
    const sort = typeof req.query.sort === "string" ? req.query.sort : "recommended";
    const pickupAt = typeof req.query.pickupAt === "string" ? req.query.pickupAt : "";
    const returnAt = typeof req.query.returnAt === "string" ? req.query.returnAt : "";
    const userLat = typeof req.query.lat === "string" ? parseFloat(req.query.lat) : NaN;
    const userLng = typeof req.query.lng === "string" ? parseFloat(req.query.lng) : NaN;

    let scheduleValidForFilter = false;
    if (pickupAt && returnAt) {
      const check = validateSchedule(pickupAt, returnAt, Date.now(), true);
      scheduleValidForFilter = check.valid;
    }

    const shopMap = new Map(allShops.map((s) => [s.id, s]));

    const enriched = allVehicles
      .map((v) => {
        const shop = shopMap.get(v.shopId);
        if (!shop || shop.verifiedStatus !== "verified") return null;

        const hasOverlap = scheduleValidForFilter
          ? allBookings.some(
              (b) =>
                b.vehicleId === v.id &&
                ["pending_partner_acceptance", "confirmed", "active"].includes(b.status) &&
                new Date(b.pickupAt).getTime() < new Date(returnAt).getTime() &&
                new Date(b.returnAt).getTime() > new Date(pickupAt).getTime()
            )
          : allBookings.some(
              (b) => b.vehicleId === v.id && b.status === "active"
            );

        const isBookable = v.available && !v.maintenanceMode && !hasOverlap;
        const distanceKm =
          !Number.isNaN(userLat) && !Number.isNaN(userLng)
            ? calculateHaversineKm(userLat, userLng, shop.lat, shop.lng)
            : null;

        return {
          ...v,
          shopName: shop.name,
          shopCity: shop.city,
          shopArea: shop.area,
          shopAddress: shop.address,
          shopIsHubX: shop.isHubX,
          shopTrustOverall: shop.trust.overall,
          distanceKm,
          isBookable,
          hasActiveOverlap: hasOverlap,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .filter((item) => {
        const shop = shopMap.get(item.shopId)!;
        if (type !== "all" && item.type !== type) return false;
        if (shopId && item.shopId !== shopId) return false;
        if (hubxOnly && !shop.isHubX) return false;
        if (availableOnly && !item.isBookable) return false;
        if (!Number.isNaN(minTrust) && shop.trust.overall < minTrust) return false;
        if (!Number.isNaN(maxPrice) && item.pricePerDay > maxPrice) return false;
        if (fuel !== "all" && !item.fuel.toLowerCase().includes(fuel)) return false;
        if (transmission !== "all" && !item.transmission.toLowerCase().includes(transmission)) return false;

        if (location) {
          // Strict city check; when searching specific locality in city, filter to matching hubs if any match that locality
          const cityTarget = extractCityToken(location);
          if (cityTarget && shop.city.toLowerCase() !== cityTarget) return false;

          const localityTokens = location
            .toLowerCase()
            .replace(/[,()]/g, " ")
            .split(/\s+/)
            .filter((t) => t.length >= 3 && t !== cityTarget && !["hub", "beach", "road", "city", "area", "central"].includes(t));

          if (localityTokens.length > 0) {
            const haystack = `${shop.name} ${shop.city} ${shop.area} ${shop.locality} ${shop.address}`.toLowerCase();
            if (!localityTokens.some((tok) => haystack.includes(tok))) return false;
          }
        }

        if (q) {
          const searchHaystack = `${item.model} ${item.brand} ${item.type} ${shop.name} ${shop.city} ${shop.area} ${shop.locality} ${shop.address}`.toLowerCase();
          if (!searchHaystack.includes(q)) return false;
        }

        return true;
      });

    enriched.sort((a, b) => {
      switch (sort) {
        case "price_asc":
          return a.pricePerDay - b.pricePerDay;
        case "price_desc":
          return b.pricePerDay - a.pricePerDay;
        case "rating_desc":
          return b.rating - a.rating;
        case "distance_asc":
          if (a.distanceKm === null && b.distanceKm === null) return 0;
          if (a.distanceKm === null) return 1;
          if (b.distanceKm === null) return -1;
          return a.distanceKm - b.distanceKm;
        default:
          return (b.shopIsHubX ? 1 : 0) - (a.shopIsHubX ? 1 : 0) || b.rating - a.rating;
      }
    });

    res.json({
      vehicles: enriched,
      total: enriched.length,
      dataSource: store.dataSource,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/vehicles/:id
marketplaceRouter.get("/vehicles/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const store = getStore();
    const vehicle = await store.findVehicleById(String(req.params.id));
    if (!vehicle) {
      return res.status(404).json({ error: { code: "VEHICLE_NOT_FOUND", message: "Vehicle not found." } });
    }
    const shop = await store.findShopById(vehicle.shopId);
    res.json({ vehicle, shop, dataSource: store.dataSource });
  } catch (err) {
    next(err);
  }
});

// GET /api/vehicles/:id/availability?pickupAt=...&returnAt=...
marketplaceRouter.get("/vehicles/:id/availability", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const store = getStore();
    const vehicle = await store.findVehicleById(String(req.params.id));
    if (!vehicle) {
      return res.status(404).json({ error: { code: "VEHICLE_NOT_FOUND", message: "Vehicle not found." } });
    }

    const pickupAt = typeof req.query.pickupAt === "string" ? req.query.pickupAt : "";
    const returnAt = typeof req.query.returnAt === "string" ? req.query.returnAt : "";

    const schedule = validateSchedule(pickupAt, returnAt);
    if (!schedule.valid) {
      return res.status(400).json({ error: { code: "INVALID_SCHEDULE", message: schedule.error } });
    }

    if (!vehicle.available || vehicle.maintenanceMode) {
      return res.json({
        available: false,
        reason: vehicle.maintenanceMode
          ? "Vehicle is currently under scheduled maintenance."
          : "Vehicle is marked out of service by the partner.",
      });
    }

    const conflicts = await store.findOverlappingBookings(vehicle.id, pickupAt, returnAt);
    if (conflicts.length > 0) {
      return res.json({
        available: false,
        reason: "Vehicle already has an overlapping booking for this schedule.",
        conflictingWindow: { pickupAt: conflicts[0].pickupAt, returnAt: conflicts[0].returnAt },
      });
    }

    res.json({ available: true, durationHours: schedule.durationHours });
  } catch (err) {
    next(err);
  }
});
