import React, { useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
  Link,
} from "react-router-dom";
import { AppProvider, useApp } from "./context/AppContext";
import { ToastProvider } from "./components/ui/ToastProvider";
import { Navbar } from "./components/common/Navbar";
import { Footer } from "./components/ui/Footer";
import { AiAssistantDrawer } from "./components/ai/AiAssistantDrawer";
import { Role } from "./types";
import { Loader2, ShieldAlert, ArrowLeft } from "lucide-react";

// Customer Pages
import { LandingPage } from "./pages/customer/LandingPage";
import { RentalsLandingPage } from "./pages/customer/RentalsLandingPage";
import { ExplorePage } from "./pages/customer/ExplorePage";
import { ShopProfilePage } from "./pages/customer/ShopProfilePage";
import { VehicleDetailPage } from "./pages/customer/VehicleDetailPage";
import { BookingFlowPage } from "./pages/customer/BookingFlowPage";
import { ActiveRidesPage } from "./pages/customer/ActiveRidesPage";
import { SavedPlacesPage } from "./pages/customer/SavedPlacesPage";
import { PaymentMethodsPage } from "./pages/customer/PaymentMethodsPage";
import { RidePreferencesPage } from "./pages/customer/RidePreferencesPage";
import { VerificationPage } from "./pages/customer/VerificationPage";
import { RewardsPage } from "./pages/customer/RewardsPage";
import { AuthPage } from "./pages/customer/AuthPage";
import { PickupInspectionPage } from "./pages/customer/PickupInspectionPage";
import { ReturnInspectionPage } from "./pages/customer/ReturnInspectionPage";

// Partner & Admin Pages
import { HubXLandingPage } from "./pages/shopkeeper/HubXLandingPage";
import { ShopkeeperDashboard } from "./pages/shopkeeper/ShopkeeperDashboard";
import { InspectionReviewPage } from "./pages/shopkeeper/InspectionReviewPage";
import { AdminDashboard } from "./pages/admin/AdminDashboard";
import { NotFoundPage } from "./pages/NotFoundPage";

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [pathname]);
  return null;
};

interface ProtectedRouteProps {
  allowedRoles?: Role[];
  children: React.ReactNode;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ allowedRoles, children }) => {
  const { currentUser, authLoading } = useApp();
  const location = useLocation();

  if (authLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-[#64748B]">
        <Loader2 size={28} className="animate-spin text-[#2563EB]" />
        <p className="text-sm font-medium">Verifying authenticated session...</p>
      </div>
    );
  }

  if (!currentUser) {
    const redirectTarget = `${location.pathname}${location.search}`;
    return <Navigate to={`/auth?redirect=${encodeURIComponent(redirectTarget)}`} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-20 text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-red-50 text-[#DC2626] flex items-center justify-center mx-auto border border-red-200">
          <ShieldAlert size={32} />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-widest text-[#DC2626]">
            403 • Unauthorized Access
          </p>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#0F172A]">
            Restricted Portal Access
          </h1>
          <p className="text-sm text-[#64748B] leading-relaxed">
            Your signed-in role (<strong className="capitalize">{currentUser.role}</strong>) does not have permission to view this portal. Required role:{" "}
            <strong className="capitalize">{allowedRoles.join(" or ")}</strong>.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="px-5 py-2.5 bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-colors inline-flex items-center gap-2"
          >
            <ArrowLeft size={14} /> Return to Marketplace
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};

const AppShell: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A] selection:bg-blue-100 selection:text-[#1D4ED8]">
      <ScrollToTop />
      <Navbar />

      <main className="flex-1">
        <Routes>
          {/* Public Marketplace */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/rentals" element={<RentalsLandingPage />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/shop/:id" element={<ShopProfilePage />} />
          <Route path="/vehicle/:id" element={<VehicleDetailPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/login" element={<Navigate to="/auth" replace />} />
          <Route path="/hubx" element={<HubXLandingPage />} />

          {/* Authenticated Customer Flows */}
          <Route
            path="/book/:vehicleId"
            element={
              <ProtectedRoute>
                <BookingFlowPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/verify"
            element={
              <ProtectedRoute>
                <VerificationPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/rides"
            element={
              <ProtectedRoute>
                <ActiveRidesPage />
              </ProtectedRoute>
            }
          />
          <Route path="/my-rides" element={<Navigate to="/rides" replace />} />
          <Route
            path="/rides/:id/inspect/pickup"
            element={
              <ProtectedRoute>
                <PickupInspectionPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/rides/:id/inspect/return"
            element={
              <ProtectedRoute>
                <ReturnInspectionPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/rides/:id/inspect/review"
            element={
              <ProtectedRoute>
                <InspectionReviewPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/saved-places"
            element={
              <ProtectedRoute>
                <SavedPlacesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/payment-methods"
            element={
              <ProtectedRoute>
                <PaymentMethodsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/preferences"
            element={
              <ProtectedRoute>
                <RidePreferencesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/rewards"
            element={
              <ProtectedRoute>
                <RewardsPage />
              </ProtectedRoute>
            }
          />

          {/* Role-Protected Fleet Partner Portal */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute allowedRoles={["partner", "admin"]}>
                <ShopkeeperDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/vehicles"
            element={
              <ProtectedRoute allowedRoles={["partner", "admin"]}>
                <ShopkeeperDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/bookings"
            element={
              <ProtectedRoute allowedRoles={["partner", "admin"]}>
                <ShopkeeperDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/pricing"
            element={
              <ProtectedRoute allowedRoles={["partner", "admin"]}>
                <ShopkeeperDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/insights"
            element={
              <ProtectedRoute allowedRoles={["partner", "admin"]}>
                <ShopkeeperDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/trust"
            element={
              <ProtectedRoute allowedRoles={["partner", "admin"]}>
                <ShopkeeperDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/fleet"
            element={
              <ProtectedRoute allowedRoles={["partner", "admin"]}>
                <ShopkeeperDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/inspections/:id"
            element={
              <ProtectedRoute allowedRoles={["partner", "admin"]}>
                <InspectionReviewPage />
              </ProtectedRoute>
            }
          />

          {/* Admin Operations */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          {/* Fallback 404 */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>

      <Footer />
      <AiAssistantDrawer />
    </div>
  );
};

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AppProvider>
          <AppShell />
        </AppProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
