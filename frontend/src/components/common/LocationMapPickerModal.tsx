import React, { useState, useMemo } from "react";
import { MapPin, Crosshair, Search, CheckCircle2, Store } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { Modal } from "../ui/Modal";
import { LiveMap } from "../gps/LiveMap";

export interface HotspotOption {
  name: string;
  city: string;
  address: string;
  lat: number;
  lng: number;
  tag: string;
}

export const POPULAR_HOTSPOTS: HotspotOption[] = [
  { name: "Panaji, Goa", city: "Goa", address: "Panaji Waterfront & EDC Complex, Goa", lat: 15.4989, lng: 73.8278, tag: "City Center" },
  { name: "Calangute, Goa", city: "Goa", address: "Calangute - Baga Main Road, North Goa", lat: 15.5439, lng: 73.7554, tag: "Beach Hub" },
  { name: "Candolim, Goa", city: "Goa", address: "Fort Aguada Rd, Candolim, Goa", lat: 15.5186, lng: 73.7667, tag: "Resort Belt" },
  { name: "Dabolim Airport (GOI), Goa", city: "Goa", address: "Airport Road, Vasco da Gama, Goa", lat: 15.3803, lng: 73.8349, tag: "Airport Hub" },
  { name: "Dehradun, Uttarakhand", city: "Dehradun", address: "Rajpur & Sahastradhara Road, Dehradun", lat: 30.3596, lng: 78.0861, tag: "Himalayan Hub" },
  { name: "Indiranagar, Bengaluru", city: "Bengaluru", address: "100 Feet Road, Indiranagar, Bengaluru", lat: 12.9716, lng: 77.6412, tag: "Tech Corridor" },
];

interface LocationMapPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentLocation: string;
  onSelectLocation: (loc: string, lat?: number, lng?: number) => void;
}

export const LocationMapPickerModal: React.FC<LocationMapPickerModalProps> = ({
  isOpen,
  onClose,
  currentLocation,
  onSelectLocation,
}) => {
  const { shops } = useApp();
  const [searchQuery, setSearchQuery] = useState("");
  const [isDetectingGps, setIsDetectingGps] = useState(false);
  const [gpsNotice, setGpsNotice] = useState<string | null>(null);

  const initialPin = useMemo(() => {
    const match = POPULAR_HOTSPOTS.find(
      (h) =>
        h.name.toLowerCase().includes(currentLocation.toLowerCase()) ||
        currentLocation.toLowerCase().includes(h.name.toLowerCase()) ||
        h.address.toLowerCase().includes(currentLocation.toLowerCase())
    );
    return match || POPULAR_HOTSPOTS[0];
  }, [currentLocation]);

  const [selectedPin, setSelectedPin] = useState<HotspotOption>(initialPin);

  const handleDetectGps = () => {
    setIsDetectingGps(true);
    setGpsNotice(null);

    if (!("geolocation" in navigator)) {
      setIsDetectingGps(false);
      setGpsNotice("Browser geolocation unavailable. Select a hub pin below.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsDetectingGps(false);
        const { latitude, longitude } = pos.coords;
        // Snap nearest hub if within 100km, else report GPS coordinates honestly
        let nearest = POPULAR_HOTSPOTS[0];
        let bestDist = Number.MAX_VALUE;
        for (const h of POPULAR_HOTSPOTS) {
          const dist = Math.hypot(h.lat - latitude, h.lng - longitude);
          if (dist < bestDist) {
            bestDist = dist;
            nearest = h;
          }
        }
        setSelectedPin({
          name: bestDist < 1.0 ? nearest.name : `GPS (${latitude.toFixed(3)}, ${longitude.toFixed(3)})`,
          city: nearest.city,
          address: `Lat ${latitude.toFixed(4)}, Lng ${longitude.toFixed(4)}`,
          lat: latitude,
          lng: longitude,
          tag: "Live GPS",
        });
        setGpsNotice(`Coordinates locked: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
      },
      () => {
        setIsDetectingGps(false);
        setSelectedPin(POPULAR_HOTSPOTS[0]);
        setGpsNotice("GPS permission denied or timed out — defaulted to Panaji, Goa hub.");
      },
      { timeout: 4000 }
    );
  };

  const filteredHotspots = POPULAR_HOTSPOTS.filter(
    (h) =>
      h.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      h.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
      h.city.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const cityShopsCount = shops.filter((s) => s.city.toLowerCase() === selectedPin.city.toLowerCase()).length;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Select Pickup City or Hub"
      subtitle="Choose a city hub, locality, or detect your current GPS coordinates"
      maxWidthClass="max-w-4xl"
    >
      <div className="space-y-4">
        {/* Search & GPS Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <label htmlFor="modal-location-search" className="sr-only">
              Search city, beach, or locality
            </label>
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]" size={15} />
            <input
              id="modal-location-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Panaji, Calangute, Dehradun, Indiranagar..."
              className="w-full pl-9 pr-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-xs font-medium text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <button
            type="button"
            onClick={handleDetectGps}
            disabled={isDetectingGps}
            className="px-4 py-2 rounded-lg font-semibold text-xs bg-[#0F172A] hover:bg-slate-800 text-white transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <Crosshair size={14} className={isDetectingGps ? "animate-spin" : ""} />
            <span>{isDetectingGps ? "Detecting GPS..." : "Auto-Detect GPS"}</span>
          </button>
        </div>

        {gpsNotice && (
          <p className="text-xs text-[#2563EB] bg-blue-50 border border-blue-200 px-3 py-2 rounded-lg">
            {gpsNotice}
          </p>
        )}

        {/* Regional Leaflet Map + Hub List */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-7 h-[280px] md:h-[340px] rounded-xl overflow-hidden border border-[#E2E8F0] relative">
            <LiveMap
              center={{ lat: selectedPin.lat, lng: selectedPin.lng }}
              zoom={12}
              shopLocation={{ lat: selectedPin.lat, lng: selectedPin.lng }}
              shopName={selectedPin.name}
              height="100%"
            />
            <div className="absolute bottom-3 left-3 z-[400] bg-white/95 border border-[#E2E8F0] rounded-lg px-3 py-1.5 text-[11px] font-semibold text-[#0F172A] flex items-center gap-1.5 shadow-sm">
              <Store size={13} className="text-[#2563EB]" />
              <span>
                {cityShopsCount} verified {selectedPin.city} hub(s)
              </span>
            </div>
          </div>

          <div className="md:col-span-5 flex flex-col justify-between gap-3">
            <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
              {filteredHotspots.length === 0 ? (
                <p className="text-xs text-[#64748B] p-4 text-center border border-[#E2E8F0] rounded-xl">
                  No hubs match "{searchQuery}".
                </p>
              ) : (
                filteredHotspots.map((hotspot) => {
                  const isSelected = selectedPin.name === hotspot.name;
                  return (
                    <button
                      type="button"
                      key={hotspot.name}
                      onClick={() => setSelectedPin(hotspot)}
                      className={`w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer flex items-start justify-between gap-2 ${
                        isSelected
                          ? "bg-blue-50/70 border-[#2563EB]"
                          : "bg-white hover:bg-[#F8FAFC] border-[#E2E8F0]"
                      }`}
                    >
                      <div className="flex items-start gap-2 min-w-0">
                        <MapPin size={14} className={isSelected ? "text-[#2563EB] mt-0.5 shrink-0" : "text-[#64748B] mt-0.5 shrink-0"} />
                        <div className="min-w-0">
                          <p className="font-heading font-bold text-xs text-[#0F172A] truncate">
                            {hotspot.name}
                          </p>
                          <p className="text-[11px] text-[#64748B] truncate">{hotspot.address}</p>
                        </div>
                      </div>
                      {isSelected && <CheckCircle2 size={15} className="text-[#2563EB] shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>

            <div className="pt-3 border-t border-[#E2E8F0] flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-[#0F172A] bg-white hover:bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectLocation(selectedPin.name, selectedPin.lat, selectedPin.lng);
                  onClose();
                }}
                className="flex-1 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-heading font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 size={14} />
                <span>Confirm Location</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
