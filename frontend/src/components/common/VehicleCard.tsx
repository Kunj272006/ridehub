import React from "react";
import type { Vehicle } from "../../types";
import { formatINR } from "../../utils/formatters";
import { handleVehicleImgError, resolveVehicleImageSrc } from "../../utils/vehicleMedia";
import { Fuel, Gauge, ShieldCheck, ChevronRight, Bike, Car, MapPin } from "lucide-react";

interface VehicleCardProps {
  vehicle: Vehicle;
  onSelect: (vehicleId: string) => void;
  onQuickBook?: (vehicleId: string) => void;
}

export const VehicleCard: React.FC<VehicleCardProps> = ({ vehicle, onSelect, onQuickBook }) => {
  const isAvailable = vehicle.isBookable !== false && vehicle.available && !vehicle.maintenanceMode;

  return (
    <article className="bg-white rounded-2xl overflow-hidden border border-[#E2E8F0] shadow-xs hover:shadow-md transition-all flex flex-col group min-w-0">
      {/* Vehicle Image */}
      <div className="relative aspect-16/10 overflow-hidden bg-slate-100">
        <img
          src={resolveVehicleImageSrc(vehicle.images[0], vehicle.model, vehicle.type)}
          alt={`${vehicle.model} rental vehicle`}
          onError={(e) => handleVehicleImgError(e, vehicle.model, vehicle.type)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-103"
        />

        {vehicle.dynamicPriceTag && (
          <div className="absolute top-3 left-3 bg-[#0F172A] text-white px-2.5 py-1 rounded-md text-[11px] font-semibold">
            {vehicle.dynamicPriceTag}
          </div>
        )}

        <div className="absolute top-3 right-3 bg-white/95 border border-[#E2E8F0] text-[#0F172A] px-2 py-1 rounded-md flex items-center gap-1 text-[11px] font-semibold">
          {vehicle.type === "car" ? <Car size={13} /> : <Bike size={13} />}
          <span className="capitalize">{vehicle.type}</span>
        </div>

        {!isAvailable && (
          <div className="absolute inset-x-0 bottom-0 bg-[#0F172A]/85 text-white text-[11px] font-bold px-3 py-1.5 text-center">
            {vehicle.maintenanceMode
              ? "Scheduled Maintenance"
              : vehicle.hasActiveOverlap
                ? "Booked for Selected Window"
                : "Currently Unavailable"}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3 min-w-0">
        <div className="min-w-0 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs text-[#64748B]">
            <span className="truncate font-medium flex items-center gap-1 min-w-0">
              <MapPin size={12} className="text-[#2563EB] shrink-0" />
              <span className="truncate">
                {vehicle.shopName || "Partner Hub"}
                {vehicle.shopArea ? ` · ${vehicle.shopArea}` : ""}
              </span>
            </span>
            <span className="font-semibold text-[#16A34A] shrink-0 flex items-center gap-1 tabular-nums">
              <ShieldCheck size={13} />
              {vehicle.totalTrips > 0 ? `${vehicle.rating.toFixed(1)} (${vehicle.totalTrips})` : "New"}
            </span>
          </div>

          <h3 className="font-heading font-bold text-base text-[#0F172A] truncate">
            <button
              type="button"
              onClick={() => onSelect(vehicle.id)}
              className="text-left hover:text-[#2563EB] transition-colors cursor-pointer truncate w-full"
            >
              {vehicle.model}
            </button>
          </h3>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#64748B]">
            <span className="bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-0.5 rounded flex items-center gap-1">
              <Fuel size={11} /> {vehicle.fuel}
            </span>
            <span className="bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-0.5 rounded flex items-center gap-1">
              <Gauge size={11} /> {vehicle.mileage}
            </span>
            <span className="bg-green-50 border border-green-200 text-[#16A34A] px-2 py-0.5 rounded font-medium">
              {vehicle.condition}
            </span>
          </div>
        </div>

        {/* Price & Action Row - zero card overflow */}
        <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 min-w-0">
          <div className="min-w-0">
            <div className="flex items-baseline gap-1 flex-wrap">
              <span className="font-heading font-bold text-lg text-[#0F172A] tabular-nums">
                {formatINR(vehicle.pricePerHour)}
              </span>
              <span className="text-xs text-[#64748B]">/hr</span>
              <span className="text-xs text-[#64748B] tabular-nums">
                · {formatINR(vehicle.pricePerDay)}/day
              </span>
            </div>
            <p className="text-[11px] text-[#64748B] tabular-nums truncate">
              Deposit: {formatINR(vehicle.deposit)}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onSelect(vehicle.id)}
              className="px-3 py-1.5 text-xs font-semibold text-[#0F172A] bg-white hover:bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg transition-colors cursor-pointer"
            >
              Details
            </button>
            <button
              type="button"
              disabled={!isAvailable}
              onClick={() => (onQuickBook ? onQuickBook(vehicle.id) : onSelect(vehicle.id))}
              className="px-3.5 py-1.5 text-xs font-bold text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer flex items-center gap-1"
            >
              <span>{isAvailable ? "Book" : "Unavailable"}</span>
              {isAvailable && <ChevronRight size={13} />}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
