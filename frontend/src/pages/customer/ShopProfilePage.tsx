import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { apiRequest, ApiError } from "../../api/client";
import { getPreviewShopById } from "../../data/previewCatalog";
import { Shop, Vehicle } from "../../types";
import { TrustScoreCard } from "../../components/common/TrustScoreCard";
import { VehicleCard } from "../../components/common/VehicleCard";
import { EmptyState, ErrorState, LoadingSkeletonGrid } from "../../components/ui/StateBlocks";
import { ArrowLeft, MapPin, CheckCircle2, Star } from "lucide-react";

export const ShopProfilePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [shop, setShop] = useState<Shop | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const res = await apiRequest<{ shop: Shop; vehicles: Vehicle[] }>(`/api/shops/${encodeURIComponent(id)}`);
        if (!active) return;
        setShop(res.shop);
        setVehicles(res.vehicles || []);
      } catch (err: unknown) {
        if (!active) return;
        const preview =
          err instanceof ApiError && (err.status === 0 || err.status >= 500 || err.code === "NETWORK_ERROR")
            ? getPreviewShopById(id)
            : null;
        if (preview) {
          setShop(preview.shop);
          setVehicles(preview.vehicles);
          setError(null);
        } else {
          setError(err instanceof Error ? err.message : "Failed to load garage profile.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <LoadingSkeletonGrid count={3} />
      </div>
    );
  }

  if (error || !shop) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <ErrorState
          title="Garage Not Found"
          message={error || "The requested garage hub does not exist."}
          onRetry={() => navigate("/explore")}
        />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <Link
        to="/explore"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-100 bg-white px-3.5 py-2 rounded-lg border border-[#E2E8F0]"
      >
        <ArrowLeft size={14} /> Back to Marketplace
      </Link>

      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#E2E8F0] shadow-xs grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {shop.isHubX && (
              <span className="bg-[#0F172A] text-white text-[10px] font-bold px-2.5 py-0.5 rounded uppercase tracking-wider">
                HubX Certified
              </span>
            )}
            <span className="verified-seal">
              <CheckCircle2 size={12} /> {shop.verifiedStatus || "Verified"}
            </span>
          </div>

          <h1 className="font-heading font-bold text-2xl sm:text-3xl text-[#0F172A]">{shop.name}</h1>
          <p className="text-sm text-[#64748B]">{shop.tagline}</p>

          <p className="text-xs text-[#64748B] flex items-center gap-1.5">
            <MapPin size={14} className="text-[#2563EB]" />
            <span>{shop.address}</span>
          </p>

          <div className="flex flex-wrap gap-2 pt-2">
            {shop.features.map((feat) => (
              <span
                key={feat}
                className="text-xs bg-[#F8FAFC] border border-[#E2E8F0] text-[#0F172A] px-3 py-1 rounded-lg font-medium"
              >
                ✓ {feat}
              </span>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5">
          <TrustScoreCard trust={shop.trust} isHubX={shop.isHubX} />
        </div>
      </div>

      {/* Garage Fleet */}
      <section className="space-y-4">
        <h2 className="font-heading font-bold text-xl text-[#0F172A]">
          Fleet at {shop.name} ({vehicles.length})
        </h2>
        {vehicles.length === 0 ? (
          <EmptyState
            title="No Vehicles Listed"
            description="This garage has not published any active vehicles yet."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {vehicles.map((v) => (
              <VehicleCard
                key={v.id}
                vehicle={{ ...v, shopName: shop.name, shopArea: shop.area }}
                onSelect={(vid) => navigate(`/vehicle/${vid}`)}
                onQuickBook={(vid) => navigate(`/book/${vid}`)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Verified Customer Reviews */}
      <section className="space-y-4">
        <h2 className="font-heading font-bold text-xl text-[#0F172A]">
          Recent Customer Reviews ({shop.reviews.length})
        </h2>
        {shop.reviews.length === 0 ? (
          <p className="text-sm text-[#64748B]">No customer reviews recorded yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {shop.reviews.map((rev, idx) => (
              <div key={rev.id || idx} className="bg-white rounded-xl p-4 border border-[#E2E8F0] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <strong className="text-[#0F172A]">{rev.author}</strong>
                  <span className="flex items-center gap-1 text-amber-500 font-bold">
                    <Star size={12} className="fill-amber-400" /> {rev.rating}.0
                  </span>
                </div>
                <p className="text-xs text-[#64748B] leading-relaxed">{rev.comment}</p>
                <span className="text-[11px] text-slate-400 block">{rev.date}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
