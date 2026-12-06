import React from "react";
import type { VehicleType } from "../types";

export function getLocalVehicleFallback(model = "", type?: VehicleType): string {
  const m = model.toLowerCase();
  if (m.includes("thar")) return "/vehicles/mahindra-thar.jpg";
  if (m.includes("creta")) return "/vehicles/hyundai-creta.jpg";
  if (m.includes("swift") || m.includes("amaze") || m.includes("brezza")) return "/vehicles/maruti-swift.jpg";
  if (m.includes("hunter") || m.includes("royal") || m.includes("enfield")) return "/vehicles/royal-enfield.jpg";
  if (m.includes("duke") || m.includes("ktm") || m.includes("raider")) return "/vehicles/ktm-duke.jpg";
  if (m.includes("ather") || m.includes("450x")) return "/vehicles/ather-450x.jpg";
  if (m.includes("activa") || type === "scooty") return "/vehicles/activa-6g.jpg";
  if (type === "car") return "/vehicles/maruti-swift.jpg";
  if (type === "bike") return "/vehicles/royal-enfield.jpg";
  return "/vehicles/activa-6g.jpg";
}

export function resolveVehicleImageSrc(
  primaryUrl: string | undefined,
  model = "",
  type?: VehicleType
): string {
  if (primaryUrl && primaryUrl.startsWith("/vehicles/")) {
    return primaryUrl;
  }
  return primaryUrl || getLocalVehicleFallback(model, type);
}

export function handleVehicleImgError(
  event: React.SyntheticEvent<HTMLImageElement>,
  model = "",
  type?: VehicleType
): void {
  const img = event.currentTarget;
  const fallback = getLocalVehicleFallback(model, type);
  if (img.dataset.fallbackApplied === "true") {
    if (!img.src.endsWith("/vehicles/activa-6g.jpg")) {
      img.src = "/vehicles/activa-6g.jpg";
    }
    return;
  }
  img.dataset.fallbackApplied = "true";
  img.src = fallback;
}
