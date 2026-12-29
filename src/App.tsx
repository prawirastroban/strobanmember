import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AnimatePresence } from "framer-motion";
import { PageTransition } from "@/components/ui/PageTransition";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { HelmetProvider } from "react-helmet-async";
import { AuthProvider } from "@/contexts/AuthContext";
import { usePresenceTracker } from "@/hooks/usePresence";
import { usePresenceHeartbeat } from "@/hooks/usePresenceHeartbeat";
import { useInstallTracker } from "@/hooks/useInstallTracker";
import { useClientVersionTracker } from "@/hooks/useClientVersionTracker";
import { useClientCommands } from "@/hooks/useClientCommands";
import { LanguageProvider } from "@/i18n/LanguageContext";
import { LoginDialogProvider } from "@/contexts/LoginDialogContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { CartProvider } from "@/contexts/CartContext";
import { FavoriteProvider } from "@/contexts/FavoriteContext";
import { CartDialogProvider } from "@/contexts/CartDialogContext";
import CartSheetDialog from "@/components/cart/CartSheetDialog";
import { OverlayQueueProvider } from "@/contexts/OverlayQueueContext";
import { VersionCheckProvider } from "@/contexts/VersionCheckContext";
import ContentSyncProvider from "@/contexts/ContentSyncContext";
import { VersionEnforcementGate } from "@/components/update/VersionEnforcementGate";
import LoginDialog from "@/components/LoginDialog";
import ProtectedRoute from "@/components/ProtectedRoute";
import AdminRoute from "@/components/AdminRoute";
import BottomNav from "@/components/BottomNav";
import InstallAppBanner from "@/components/InstallAppBanner";
import NotificationBridge from "@/components/NotificationBridge";
import StandaloneNotifPrompt from "@/components/StandaloneNotifPrompt";
import CookieConsentBanner from "@/components/CookieConsentBanner";
import MaintenanceGate from "@/components/MaintenanceGate";
import SwipeBackProvider from "@/components/SwipeBackProvider";
import ScrollManager from "@/components/ScrollManager";
import BrandingSync from "@/components/BrandingSync";
import SEOMeta from "@/components/SEOMeta";
import GAPageviewTracker from "@/components/GAPageviewTracker";
import WhatsAppRequiredGate from "@/components/WhatsAppRequiredGate";
import OnboardingWizard from "@/components/onboarding/OnboardingWizard";
import NativeCompleteProfile from "@/components/onboarding/NativeCompleteProfile";
import NativeLoginGate from "@/components/auth/NativeLoginGate";
import PlayStoreGate from "@/components/PlayStoreGate";
import { SplashController } from "@/components/SplashController";
import MergedAccountGuard from "@/components/auth/MergedAccountGuard";
import AndroidBackHandler from "@/components/AndroidBackHandler";
import NativeAuthBridge from "@/components/NativeAuthBridge";
import Index from "./pages/Index";
import React, { Suspense } from "react";
import { PageLoader } from "@/components/ui/PageLoader";

const Booking = React.lazy(() => import("./pages/Booking"));
const Auth = React.lazy(() => import("./pages/Auth"));
const ResetPassword = React.lazy(() => import("./pages/ResetPassword"));
const ResetPasswordWA = React.lazy(() => import("./pages/ResetPasswordWA"));
const AuthCallback = React.lazy(() => import("./pages/AuthCallback"));
const Admin = React.lazy(() => import("./pages/Admin"));
const Profile = React.lazy(() => import("./pages/Profile"));
const NotFound = React.lazy(() => import("./pages/NotFound"));
const MyVehicles = React.lazy(() => import("./pages/MyVehicles"));
const VehicleDetail = React.lazy(() => import("./pages/VehicleDetail"));
const InvoiceView = React.lazy(() => import("./pages/InvoiceView"));
const BookingStatus = React.lazy(() => import("./pages/BookingStatus"));
const ServiceCompleted = React.lazy(() => import("./pages/ServiceCompleted"));
const MyBooking = React.lazy(() => import("./pages/MyBooking"));
const ManualPayment = React.lazy(() => import("./pages/ManualPayment"));
const ReminderService = React.lazy(() => import("./pages/ReminderService"));
const Loyalty = React.lazy(() => import("./pages/Loyalty"));
const Promo = React.lazy(() => import("./pages/Promo"));
const Cabang = React.lazy(() => import("./pages/Cabang"));
const Katalog = React.lazy(() => import("./pages/Katalog"));
const ProductDetail = React.lazy(() => import("./pages/ProductDetail"));
const Pricelist = React.lazy(() => import("./pages/Pricelist"));
const Pesanan = React.lazy(() => import("./pages/Pesanan"));

const LegalPage = React.lazy(() => import("./pages/LegalPage"));
const PublicReviewForm = React.lazy(() => import("./pages/PublicReviewForm"));
const PublicBookingTracker = React.lazy(() => import("./pages/PublicBookingTracker"));
const ClaimAccount = React.lazy(() => import("./pages/ClaimAccount"));
const Feedback = React.lazy(() => import("./pages/Feedback"));
const CashbackHistory = React.lazy(() => import("./pages/CashbackHistory"));
const NotificationCenter = React.lazy(() => import("./pages/NotificationCenter"));
const OAuthBrokerFallback = React.lazy(() => import("./pages/OAuthBrokerFallback"));
const SPKDetail = React.lazy(() => import("./pages/spk/SPKDetail"));
const SPKNewForm = React.lazy(() => import("./pages/spk/SPKNewForm"));
const SPKPrint = React.lazy(() => import("./pages/spk/SPKPrint"));
const SPKPublicTracker = React.lazy(() => import("./pages/spk/SPKPublicTracker"));
const SPKCustomerApprove = React.lazy(() => import("./pages/spk/SPKCustomerApprove"));
const LegacyRedirect = React.lazy(() => import("@/components/LegacyRedirect"));

const queryClient = new QueryClient();

// Track the user's last visited page so the auth flow can return them there.
const RouteTracker = () => {
  const location = useLocation();
  useEffect(() => {
    const path = location.pathname + location.search;
    if (path.startsWith("/auth") || path.startsWith("/reset-password")) return;
    // (also covers /auth/callback)
    try {
      sessionStorage.setItem("lastVisitedPath", path);
    } catch {
      /* ignore storage errors */
    }
  }, [location.pathname, location.search]);
  return null;
};

// Capture ?ref=CODE on any landing and persist for post-signup attach.
const ReferralCapture = () => {
  const location = useLocation();
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const code = params.get("ref");
    if (code && /^[A-Za-z0-9-]{3,20}$/.test(code)) {
      try { localStorage.setItem("pending_ref_code", code.toUpperCase()); } catch {}
    }
  }, [location.search]);
  return null;
};

// Marks the logged-in user as online in the global presence channel.
const PresenceTracker = () => {
  usePresenceTracker();
  return null;
};

// Per-route heartbeat used by the notification engine to skip push when the
// user is already viewing the related page (smart delivery).
const PresenceRouteBeat = () => {
  usePresenceHeartbeat();
  return null;
};

// Logs a one-time install event when the app is opened in standalone mode.
const InstallTracker = () => {
  useInstallTracker();
  return null;
};

const ClientVersionTracker = () => { useClientVersionTracker(); return null; };
const ClientCommandsListener = () => { useClientCommands(); return null; };

// Listens for `push-navigate` custom events (fired by native/web push handlers
// when the user taps a notification) and performs SPA navigation.
const PushNavigateBridge = () => {
  const navigate = useNavigate();
  useEffect(() => {
    const handler = (e: Event) => {
      const route = (e as CustomEvent).detail?.route;
      if (typeof route === "string" && route.startsWith("/")) {
        navigate(route);
      }
    };
    window.addEventListener("push-navigate", handler);
    return () => window.removeEventListener("push-navigate", handler);
  }, [navigate]);
  return null;
};

// Native plugin bootstrap (StatusBar edge-to-edge). Runs after first paint via
// requestIdleCallback so plugin loading never blocks render or touch input.
const NativeBootstrap = () => {
  useEffect(() => {
    let cancelled = false;
    const run = () => {
      if (cancelled) return;
      import("@capacitor/core")
        .then(({ Capacitor }) => {
          if (cancelled || !Capacitor.isNativePlatform()) return;
          return import("@capacitor/status-bar").then(({ StatusBar, Style }) => {
            StatusBar.setOverlaysWebView({ overlay: true }).catch(() => {});
            StatusBar.setStyle({ style: Style.Light }).catch(() => {});
            StatusBar.setBackgroundColor?.({ color: "#00000000" }).catch(() => {});
          });
        })
        .catch(() => {});
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    };
    const id = w.requestIdleCallback
      ? w.requestIdleCallback(run, { timeout: 1500 })
      : window.setTimeout(run, 0);
    return () => {
      cancelled = true;
      if (!w.requestIdleCallback) window.clearTimeout(id as number);
    };
  }, []);
  return null;
};

const AnimatedRoutes = () => {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <PageTransition key={location.pathname}>
        <Suspense fallback={<PageLoader />}>
          <Routes location={location}>
            <Route path="/~oauth/*" element={<OAuthBrokerFallback />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/auth/native-callback" element={<AuthCallback />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/reset-password-wa" element={<ResetPasswordWA />} />
            <Route path="/" element={<Index />} />
            <Route path="/promo" element={<Promo />} />
            <Route path="/pesanan" element={<ProtectedRoute><Pesanan /></ProtectedRoute>} />
            <Route path="/cabang" element={<Cabang />} />
            <Route path="/katalog" element={<Katalog />} />
            <Route path="/katalog/:slug" element={<ProductDetail />} />
            <Route path="/pricelist" element={<AdminRoute><Pricelist /></AdminRoute>} />

            <Route
              path="/booking"
              element={
                <ProtectedRoute>
                  <Booking />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/*"
              element={
                <AdminRoute>
                  <Admin />
                </AdminRoute>
              }
            />
            {/* Legacy redirects */}
            <Route path="/admin/*" element={<Navigate to="/dashboard" replace />} />
            <Route path="/staff-setting" element={<Navigate to="/dashboard" replace />} />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile/history"
              element={<LegacyRedirect to="/pesanan?tab=riwayat" />}
            />
            <Route
              path="/profile/history-perawatan"
              element={<LegacyRedirect to="/pesanan?tab=riwayat" />}
            />
            <Route
              path="/invoice/:bookingId"
              element={
                <ProtectedRoute>
                  <InvoiceView />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-vehicles"
              element={
                <ProtectedRoute>
                  <MyVehicles />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-vehicles/:id"
              element={
                <ProtectedRoute>
                  <VehicleDetail />
                </ProtectedRoute>
              }
            />
            {/* Legacy cart/checkout routes redirect to booking */}
            <Route path="/checkout-coming-soon" element={<Navigate to="/booking" replace />} />
            <Route path="/checkout" element={<Navigate to="/booking" replace />} />
            <Route
              path="/booking/status/:bookingId"
              element={
                <ProtectedRoute>
                  <BookingStatus />
                </ProtectedRoute>
              }
            />
            <Route path="/service/progress/:bookingId" element={<Navigate to="/my-booking" replace />} />
            <Route
              path="/service/completed/:bookingId"
              element={
                <ProtectedRoute>
                  <ServiceCompleted />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-booking"
              element={<Navigate to="/pesanan" replace />}
            />
            <Route
              path="/my-booking/:bookingId"
              element={
                <ProtectedRoute>
                  <MyBooking />
                </ProtectedRoute>
              }
            />
            <Route
              path="/payment/manual/:bookingId"
              element={
                <ProtectedRoute>
                  <ManualPayment />
                </ProtectedRoute>
              }
            />
            <Route
              path="/reminder-service"
              element={
                <ProtectedRoute>
                  <ReminderService />
                </ProtectedRoute>
              }
            />
            <Route
              path="/loyalty"
              element={
                <ProtectedRoute>
                  <Loyalty />
                </ProtectedRoute>
              }
            />
            <Route
              path="/cashback-history"
              element={
                <ProtectedRoute>
                  <CashbackHistory />
                </ProtectedRoute>
              }
            />
            <Route path="/referral" element={<Navigate to="/profile" replace />} />
            <Route path="/legal/:slug" element={<LegalPage />} />
            <Route path="/review/:token" element={<PublicReviewForm />} />
            <Route path="/t/:token" element={<PublicBookingTracker />} />
            <Route path="/claim/:token" element={<ClaimAccount />} />
            <Route path="/feedback" element={<Feedback />} />
            <Route path="/update-center" element={<Navigate to="/" replace />} />
            <Route path="/spk" element={<Navigate to="/dashboard/spk/all" replace />} />
            <Route
              path="/spk/new"
              element={
                <ProtectedRoute>
                  <SPKNewForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="/spk/:id"
              element={
                <ProtectedRoute>
                  <SPKDetail />
                </ProtectedRoute>
              }
            />
            <Route
              path="/spk/:id/print"
              element={<SPKPrint />}
            />
            <Route
              path="/spk/:id/track"
              element={<SPKPublicTracker />}
            />
            <Route
              path="/spk/:id/approve"
              element={
                <ProtectedRoute>
                  <SPKCustomerApprove />
                </ProtectedRoute>
              }
            />
            <Route
              path="/notifications"
              element={
                <ProtectedRoute>
                  <NotificationCenter />
                </ProtectedRoute>
              }
            />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </PageTransition>
    </AnimatePresence>
  );
};

const App = () => (
  <HelmetProvider>
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
    <LanguageProvider>
    <AuthProvider>
      <LoginDialogProvider>
      <CartProvider>
      <FavoriteProvider>
      <CartDialogProvider>
      <OverlayQueueProvider>
      <VersionCheckProvider>
      <ContentSyncProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <a href="#main" className="skip-to-content">Lewati ke konten</a>
          <LoginDialog />
          <RouteTracker />
          <ReferralCapture />
          <PresenceTracker />
          <PresenceRouteBeat />
          <InstallTracker />
          <ClientVersionTracker />
          <ClientCommandsListener />
          <PushNavigateBridge />
          <NativeBootstrap />
          <ScrollManager />
          <BrandingSync />
          <SEOMeta />
          <GAPageviewTracker />
          <SplashController />
          <PlayStoreGate />
          <WhatsAppRequiredGate />
          <OnboardingWizard />
          <NativeLoginGate />
          <MergedAccountGuard />
          <NativeCompleteProfile />
          <AndroidBackHandler />
          <NativeAuthBridge />
          <SwipeBackProvider>
          <VersionEnforcementGate>
          <AnimatedRoutes />
          </VersionEnforcementGate>
          </SwipeBackProvider>
          <BottomNav />
          <InstallAppBanner />
          <NotificationBridge />
          <StandaloneNotifPrompt />
          <CookieConsentBanner />
          <MaintenanceGate />
          <CartSheetDialog />
        </BrowserRouter>
      </TooltipProvider>
      </ContentSyncProvider>
      </VersionCheckProvider>
      </OverlayQueueProvider>
      </CartDialogProvider>
      </FavoriteProvider>
      </CartProvider>
      </LoginDialogProvider>
    </AuthProvider>
    </LanguageProvider>
    </ThemeProvider>
  </QueryClientProvider>
  </HelmetProvider>
);

export default App;
