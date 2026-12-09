import React, { useState, useEffect, useCallback } from "react";
import { apiRequest } from "../../api/client";
import { Booking, Shop, User } from "../../types";
import { formatINR, formatDateTime } from "../../utils/formatters";
import { ErrorState, EmptyState } from "../../components/ui/StateBlocks";
import { PageBanner } from "../../components/common/PageBanner";
import { useToast } from "../../components/ui/ToastProvider";
import {
  Users,
  Store,
  FileCheck2,
  CheckCircle2,
  XCircle,
  Loader2,
  Bike,
  RefreshCw,
} from "lucide-react";

interface AdminOverviewResponse {
  stats: {
    totalUsers: number;
    pendingKyc: number;
    totalShops: number;
    pendingPartners: number;
    totalVehicles: number;
    totalBookings: number;
  };
  users: User[];
  shops: Shop[];
  bookings: Booking[];
}

export const AdminDashboard: React.FC = () => {
  const { showToast } = useToast();

  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [rejectionReasons, setRejectionReasons] = useState<Record<string, string>>({});

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = await apiRequest<AdminOverviewResponse>("/api/admin/overview");
      setData(resp);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load admin console.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const handleKycDecision = async (userId: string, status: "Verified" | "Rejected") => {
    setActionBusyId(userId);
    try {
      const reason = rejectionReasons[userId]?.trim() || "Document clarity insufficient";
      await apiRequest(`/api/admin/kyc/${userId}/review`, {
        method: "POST",
        body: JSON.stringify({
          status,
          ...(status === "Rejected" ? { reason } : {}),
        }),
      });
      showToast(
        status === "Verified"
          ? "User KYC verified and +150 bonus points awarded."
          : "User KYC marked as Rejected.",
        status === "Verified" ? "success" : "info"
      );
      await loadOverview();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Failed to update KYC status.", "error");
    } finally {
      setActionBusyId(null);
    }
  };

  const handlePartnerVerify = async (shopId: string, verifiedStatus: "verified" | "suspended") => {
    setActionBusyId(shopId);
    try {
      await apiRequest(`/api/admin/partners/${shopId}/verify`, {
        method: "POST",
        body: JSON.stringify({ verifiedStatus }),
      });
      showToast(
        verifiedStatus === "verified"
          ? "Partner shop verified and activated."
          : "Partner shop suspended.",
        verifiedStatus === "verified" ? "success" : "info"
      );
      await loadOverview();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Failed to update partner status.", "error");
    } finally {
      setActionBusyId(null);
    }
  };

  if (loading && !data) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 flex flex-col items-center justify-center gap-3 text-[#64748B]">
        <Loader2 size={32} className="animate-spin text-[#2563EB]" />
        <p className="text-sm font-medium">Loading platform governance telemetry...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <ErrorState
          title="Administrator Console Unavailable"
          message={error || "Unable to verify administrator privileges."}
          onRetry={() => void loadOverview()}
        />
      </div>
    );
  }

  const pendingKycUsers = data.users.filter((u) => u.docsStatus === "Under Review");
  const partnerQueue = data.shops;

  return (
    <div className="pb-16 space-y-6">
      <PageBanner
        eyebrow="Server-Verified Administrator"
        title="RideHub Operations Console"
        accentWord="Console"
        subtitle="Verify renter KYC submissions, approve partner garages, and monitor cross-city bookings."
        rightBadge={
          <button
            type="button"
            onClick={() => void loadOverview()}
            disabled={loading}
            className="px-4 py-2 bg-white/15 hover:bg-white/25 border border-white/25 backdrop-blur-md rounded-full text-xs font-bold text-white flex items-center gap-2 cursor-pointer transition-colors"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh Data
          </button>
        }
      />

      <div className="-mt-8 relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
          <p className="text-xs text-[#64748B] font-medium flex items-center gap-1.5">
            <Users size={14} className="text-[#2563EB]" /> Registered Users
          </p>
          <p className="font-heading font-bold text-2xl text-[#0F172A] mt-2">
            {data.stats.totalUsers}
          </p>
          <p className="text-[11px] text-[#64748B] mt-1">{data.stats.pendingKyc} pending KYC</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
          <p className="text-xs text-[#64748B] font-medium flex items-center gap-1.5">
            <Store size={14} className="text-[#16A34A]" /> Partner Hubs
          </p>
          <p className="font-heading font-bold text-2xl text-[#0F172A] mt-2">
            {data.stats.totalShops}
          </p>
          <p className="text-[11px] text-[#64748B] mt-1">
            {data.stats.pendingPartners} awaiting approval
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
          <p className="text-xs text-[#64748B] font-medium flex items-center gap-1.5">
            <Bike size={14} className="text-[#2563EB]" /> Fleet Units
          </p>
          <p className="font-heading font-bold text-2xl text-[#0F172A] mt-2">
            {data.stats.totalVehicles}
          </p>
          <p className="text-[11px] text-[#64748B] mt-1">Across all city hubs</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
          <p className="text-xs text-[#64748B] font-medium flex items-center gap-1.5">
            <FileCheck2 size={14} className="text-[#0F172A]" /> Total Bookings
          </p>
          <p className="font-heading font-bold text-2xl text-[#0F172A] mt-2">
            {data.stats.totalBookings}
          </p>
          <p className="text-[11px] text-[#64748B] mt-1">Audit-logged ledger</p>
        </div>
      </div>

      {/* KYC Queue */}
      <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
          <h2 className="font-heading font-bold text-lg text-[#0F172A]">
            KYC Verification Queue ({pendingKycUsers.length})
          </h2>
          <span className="text-xs text-[#64748B]">Approving awards +150 one-time bonus pts</span>
        </div>

        {pendingKycUsers.length === 0 ? (
          <EmptyState
            icon={<CheckCircle2 size={22} className="text-[#16A34A]" />}
            title="No pending KYC applications"
            description="All submitted customer identities and licences have been reviewed."
          />
        ) : (
          <div className="space-y-3">
            {pendingKycUsers.map((user) => (
              <div
                key={user.id}
                className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="font-bold text-sm text-[#0F172A]">
                    {user.name} <span className="text-xs font-mono text-[#64748B]">({user.phone})</span>
                  </p>
                  <p className="text-xs text-[#64748B]">
                    {user.email} • DL Uploaded: {user.hasDrivingLicence ? "Yes" : "No"} • ID Uploaded:{" "}
                    {user.hasNationalId ? "Yes" : "No"}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    placeholder="Rejection reason (if rejecting)"
                    value={rejectionReasons[user.id] || ""}
                    onChange={(e) =>
                      setRejectionReasons((prev) => ({ ...prev, [user.id]: e.target.value }))
                    }
                    className="px-3 py-1.5 border border-[#E2E8F0] rounded-lg text-xs bg-white w-56"
                  />
                  <button
                    type="button"
                    disabled={actionBusyId === user.id}
                    onClick={() => void handleKycDecision(user.id, "Verified")}
                    className="px-3.5 py-2 bg-[#16A34A] hover:bg-green-700 text-white text-xs font-bold rounded-lg flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 size={14} /> Approve KYC
                  </button>
                  <button
                    type="button"
                    disabled={actionBusyId === user.id}
                    onClick={() => void handleKycDecision(user.id, "Rejected")}
                    className="px-3.5 py-2 bg-red-50 hover:bg-red-100 border border-red-200 text-[#DC2626] text-xs font-bold rounded-lg flex items-center gap-1 cursor-pointer"
                  >
                    <XCircle size={14} /> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Partner Hubs */}
      <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
          <h2 className="font-heading font-bold text-lg text-[#0F172A]">
            Partner Garages & Verification ({partnerQueue.length})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[#64748B] uppercase text-[11px]">
                <th className="py-2.5 pr-4">Garage Name</th>
                <th className="py-2.5 px-4">Location</th>
                <th className="py-2.5 px-4">Plan</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 pl-4 text-right">Governance Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {partnerQueue.map((shop) => (
                <tr key={shop.id} className="hover:bg-[#F8FAFC]">
                  <td className="py-3 pr-4 font-bold text-[#0F172A]">{shop.name}</td>
                  <td className="py-3 px-4 text-[#64748B]">
                    {shop.area}, {shop.city}
                  </td>
                  <td className="py-3 px-4 font-medium">{shop.plan?.name || "Trial"}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold capitalize ${
                        shop.verifiedStatus === "verified"
                          ? "bg-green-50 text-[#16A34A]"
                          : shop.verifiedStatus === "suspended"
                            ? "bg-red-50 text-[#DC2626]"
                            : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {shop.verifiedStatus || "pending"}
                    </span>
                  </td>
                  <td className="py-3 pl-4 text-right space-x-2 whitespace-nowrap">
                    {shop.verifiedStatus !== "verified" && (
                      <button
                        type="button"
                        disabled={actionBusyId === shop.id}
                        onClick={() => void handlePartnerVerify(shop.id, "verified")}
                        className="px-3 py-1.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold rounded-lg cursor-pointer"
                      >
                        Approve Partner
                      </button>
                    )}
                    {shop.verifiedStatus !== "suspended" && (
                      <button
                        type="button"
                        disabled={actionBusyId === shop.id}
                        onClick={() => void handlePartnerVerify(shop.id, "suspended")}
                        className="px-3 py-1.5 border border-red-200 bg-red-50 hover:bg-red-100 text-[#DC2626] font-bold rounded-lg cursor-pointer"
                      >
                        Suspend
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Recent Bookings Ledger */}
      <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-4">
        <h2 className="font-heading font-bold text-lg text-[#0F172A] border-b border-[#E2E8F0] pb-3">
          Recent Platform Bookings ({data.bookings.length})
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[#64748B] uppercase text-[11px]">
                <th className="py-2.5 pr-4">Booking ID</th>
                <th className="py-2.5 px-4">Customer</th>
                <th className="py-2.5 px-4">Schedule (IST)</th>
                <th className="py-2.5 px-4">Total</th>
                <th className="py-2.5 pl-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {data.bookings.slice(0, 15).map((b) => (
                <tr key={b.id} className="hover:bg-[#F8FAFC]">
                  <td className="py-3 pr-4 font-mono font-bold text-[#0F172A]">#{b.id}</td>
                  <td className="py-3 px-4 text-[#0F172A]">{b.customerName}</td>
                  <td className="py-3 px-4 text-[#64748B]">
                    {formatDateTime(b.pickupAt)} → {formatDateTime(b.returnAt)}
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-[#0F172A]">
                    {formatINR(b.total)}
                  </td>
                  <td className="py-3 pl-4">
                    <span className="px-2 py-0.5 rounded bg-[#F8FAFC] border border-[#E2E8F0] font-semibold capitalize">
                      {b.status.replace(/_/g, " ")}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      </div>
    </div>
  );
};
