import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import React, { Suspense, useEffect, useRef, lazy } from "react";
import { HelmetProvider } from "react-helmet-async";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { usePresenceTracker } from "@/hooks/usePresence";
import { usePresenceHeartbeat } from "@/hooks/usePresenceHeartbeat";
import { useInstallTracker } from "@/hooks/useInstallTracker";
import { useClientVersionTracker } from "@/hooks/useClientVersionTracker";
import { useClientCommands } from "@/hooks/useClientCommands";
import { LanguageProvider } from "@/i18n/LanguageContext";
import { LoginDialogProvider } from "@/contexts/LoginDialogContext";
import { NavbarProvider } from "@/contexts/NavbarContext";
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
import MergedAccountGuard from "@/components/auth/MergedAccountGuard";
import AndroidBackHandler from "@/components/AndroidBackHandler";
import NativeAuthBridge from "@/components/NativeAuthBridge";
import PageLoader from "@/components/PageLoader";
import PageTransition from "@/components/PageTransition";
import { AnimatePresence } from "framer-motion";
import Index from "./pages/Index";
import Booking from "./pages/Booking";
import Auth from "./pages/Auth";
import ResetPassword from "./pages/ResetPassword";
import ResetPasswordWA from "./pages/ResetPasswordWA";
import AuthCallback from "./pages/AuthCallback";
import Profile from "./pages/Profile";
import NotFound from "./pages/NotFound";
import MyVehicles from "./pages/MyVehicles";
import VehicleDetail from "./pages/VehicleDetail";
import InvoiceView from "./pages/InvoiceView";
import BookingStatus from "./pages/BookingStatus";
import ServiceCompleted from "./pages/ServiceCompleted";
import MyBooking from "./pages/MyBooking";
import ManualPayment from "./pages/ManualPayment";
import ReminderService from "./pages/ReminderService";
import Loyalty from "./pages/Loyalty";
import Promo from "./pages/Promo";
import Cabang from "./pages/Cabang";
import Pesanan from "./pages/Pesanan";

// Heavy pages — lazy loaded
const Admin = lazy(() => import("./pages/Admin").then((m) => ({ default: m.Admin })));
const Katalog = lazy(() => import("./pages/Katalog").then((m) => ({ default: m.Katalog })));
const ProductDetail = lazy(() => import("./pages/ProductDetail").then((m) => ({ default: m.ProductDetail })));
const Pricelist = lazy(() => import("./pages/Pricelist").then((m) => ({ default: m.Pricelist })));
const Booking = lazy(() => import("./pages/Booking").then((m) => ({ default: m.Booking })));
const Auth = lazy(() => import("./pages/Auth").then((m) => ({ default: m.Auth })));
const ResetPassword = lazy(() => import("./pages/ResetPassword").then((m) => ({ default: m.ResetPassword })));
const ResetPasswordWA = lazy(() => import("./pages/ResetPasswordWA").then((m) => ({ default: m.ResetPasswordWA })));
const AuthCallback = lazy(() => import("./pages/AuthCallback").then((m) => ({ default: m.AuthCallback })));
const Profile = lazy(() => import("./pages/Profile").then((m) => ({ default: m.Profile })));
const NotFound = lazy(() => import("./pages/NotFound").then((m) => ({ default: m.NotFound })));
const MyVehicles = lazy(() => import("./pages/MyVehicles").then((m) => ({ default: m.MyVehicles })));
const VehicleDetail = lazy(() => import("./pages/VehicleDetail").then((m) => ({ default: m.VehicleDetail })));
const InvoiceView = lazy(() => import("./pages/InvoiceView").then((m) => ({ default: m.InvoiceView })));
const BookingStatus = lazy(() => import("./pages/BookingStatus").then((m) => ({ default: m.BookingStatus })));
const ServiceCompleted = lazy(() => import("./pages/ServiceCompleted").then((m) => ({ default: m.ServiceCompleted })));
const MyBooking = lazy(() => import("./pages/MyBooking").then((m) => ({ default: m.MyBooking })));
const ManualPayment = lazy(() => import("./pages/ManualPayment").then((m) => ({ default: m.ManualPayment })));
const ReminderService = lazy(() => import("./pages/ReminderService").then((m) => ({ default: m.ReminderService })));
const Loyalty = lazy(() => import("./pages/Loyalty").then((m) => ({ default: m.Loyalty })));
const Promo = lazy(() => import("./pages/Promo").then((m) => ({ default: m.Promo })));
const Cabang = lazy(() => import("./pages/Cabang").then((m) => ({ default: m.Cabang })));
const Pesanan = lazy(() => import("./pages/Pesanan").then((m) => ({ default: m.Pesanan })));
const SPKDetail = lazy(() => import("./pages/spk/SPKDetail").then((m) => ({ default: m.SPKDetail })));
const SPKNewForm = lazy(() => import("./pages/spk/SPKNewForm").then((m) => ({ default: m.SPKNewForm })));
const SPKPrint = lazy(() => import("./pages/spk/SPKPrint").then((m) => ({ default: m.SPKPrint })));
const SPKPublicTracker = lazy(() => import("./pages/spk/SPKPublicTracker").then((m) => ({ default: m.SPKPublicTracker })));
const SPKCustomerApprove = lazy(() => import("./pages/spk/SPKCustomerApprove").then((m) => ({ default: m.SPKCustomerApprove })));
const CashbackHistory = lazy(() => import("./pages/CashbackHistory").then((m) => ({ default: m.CashbackHistory })));
const NotificationCenter = lazy(() => import("./pages/NotificationCenter").then((m) => ({ default: m.NotificationCenter })));
const Feedback = lazy(() => import("./pages/Feedback").then((m) => ({ default: m.Feedback })));
const LegalPage = lazy(() => import("./pages/LegalPage").then((m) => ({ default: m.LegalPage })));
const PublicReviewForm = lazy(() => import("./pages/PublicReviewForm").then((m) => ({ default: m.PublicReviewForm })));
const PublicBookingTracker = lazy(() => import("./pages/PublicBookingTracker").then((m) => ({ default: m.PublicBookingTracker })));
const ClaimAccount = lazy(() => import("./pages/ClaimAccount").then((m) => ({ default: m.ClaimAccount })));
const OAuthBrokerFallback = lazy(() => import("./pages/OAuthBrokerFallback").then((m) => ({ default: m.OAuthBrokerFallback })));
import LegacyRedirect from "@/components/LegacyRedirect";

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

// Calls window.__hideSplash() once auth is settled and first page data renders.
const SplashGate = () => {
  const { loading } = useAuth();
  const called = React.useRef(false);
  React.useEffect(() => {
    if (!loading && !called.current) {
      called.current = true;
      const hide = (window as Window & { __hideSplash?: () => void }).__hideSplash;
      if (hide) hide();
    }
  }, [loading]);
  return null;
};

const PushNavigateBridge = () => {
  const navigate = useNavigate();
  useEffect(() => {
    const handler = (e: Event) => {
      const route = (e as CustomEvent).detail?.route;
      if (typeof route === "string" && route.startsWith("/")) {
        navigate(route);
      }
    };
    window.addEventListener("push-navigate", handler as EventListener);
    return () => window.removeEventListener("push-navigate", handler as EventListener);
  }, []);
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

const AppContent = () => {
  const location = useLocation();
  return (
    <>
      <a href="#main" className="skip-to-content">Lewati ke konten</a>
      <div id="navbar-portal" className="relative z-50" />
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
      <WhatsAppRequiredGate />
      <OnboardingWizard />
      <NativeLoginGate />
      <MergedAccountGuard />
      <NativeCompleteProfile />
      <AndroidBackHandler />
      <NativeAuthBridge />
      <SplashGate />
      <SwipeBackProvider>
      <VersionEnforcementGate>
      <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/~oauth/*" element={<PageTransition><Suspense fallback={<PageLoader />}><OAuthBrokerFallback /></Suspense></PageTransition>} />
        <Route path="/auth" element={<PageTransition><Suspense fallback={<PageLoader />}><Auth /></Suspense></PageTransition>} />
        <Route path="/auth/callback" element={<PageTransition><Suspense fallback={<PageLoader />}><AuthCallback /></Suspense></PageTransition>} />
        <Route path="/auth/native-callback" element={<PageTransition><Suspense fallback={<PageLoader />}><AuthCallback /></Suspense></PageTransition>} />
        <Route path="/reset-password" element={<PageTransition><Suspense fallback={<PageLoader />}><ResetPassword /></Suspense></PageTransition>} />
        <Route path="/reset-password-wa" element={<PageTransition><Suspense fallback={<PageLoader />}><ResetPasswordWA /></Suspense></PageTransition>} />
        <Route path="/" element={<PageTransition><Index /></PageTransition>} />
        <Route path="/promo" element={<PageTransition><Suspense fallback={<PageLoader />}><Promo /></Suspense></PageTransition>} />
        <Route path="/pesanan" element={<PageTransition><ProtectedRoute><Suspense fallback={<PageLoader />}><Pesanan /></Suspense></ProtectedRoute></PageTransition>} />
        <Route path="/cabang" element={<PageTransition><Suspense fallback={<PageLoader />}><Cabang /></Suspense></PageTransition>} />
        <Route path="/katalog" element={<PageTransition><Suspense fallback={<PageLoader />}><Katalog /></Suspense></PageTransition>} />
        <Route path="/katalog/:slug" element={<PageTransition><Suspense fallback={<PageLoader />}><ProductDetail /></Suspense></PageTransition>} />
        <Route path="/pricelist" element={<PageTransition><AdminRoute><Suspense fallback={<PageLoader />}><Pricelist /></Suspense></AdminRoute></PageTransition>} />

        <Route
          path="/booking"
          element={
            <PageTransition>
              <ProtectedRoute>
                <Suspense fallback={<PageLoader />}><Booking /></Suspense>
              </ProtectedRoute>
            </PageTransition>
          }
        />
        <Route
          path="/dashboard/*"
          element={
            <PageTransition>
              <AdminRoute>
                <Suspense fallback={<PageLoader />}><Admin /></Suspense>
              </AdminRoute>
            </PageTransition>
          }
        />
        {/* Legacy redirects */}
        <Route path="/admin/*" element={<Navigate to="/dashboard" replace />} />
        <Route path="/staff-setting" element={<Navigate to="/dashboard" replace />} />
        <Route
          path="/profile"
          element={
            <PageTransition>
              <ProtectedRoute>
                <Suspense fallback={<PageLoader />}><Profile /></Suspense>
              </ProtectedRoute>
            </PageTransition>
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
            <PageTransition>
              <ProtectedRoute>
                <Suspense fallback={<PageLoader />}><InvoiceView /></Suspense>
              </ProtectedRoute>
            </PageTransition>
          }
        />
        <Route
          path="/my-vehicles"
          element={
            <PageTransition>
              <ProtectedRoute>
                <Suspense fallback={<PageLoader />}><MyVehicles /></Suspense>
              </ProtectedRoute>
            </PageTransition>
          }
        />
        <Route
          path="/my-vehicles/:id"
          element={
            <PageTransition>
              <ProtectedRoute>
                <Suspense fallback={<PageLoader />}><VehicleDetail /></Suspense>
              </ProtectedRoute>
            </PageTransition>
          }
        />
        {/* Legacy cart/checkout routes redirect to booking */}
        <Route path="/checkout-coming-soon" element={<Navigate to="/booking" replace />} />
        <Route path="/checkout" element={<Navigate to="/booking" replace />} />
        <Route
          path="/booking/status/:bookingId"
          element={
            <PageTransition>
              <ProtectedRoute>
                <Suspense fallback={<PageLoader />}><BookingStatus /></Suspense>
              </ProtectedRoute>
            </PageTransition>
          }
        />
        <Route path="/service/progress/:bookingId" element={<Navigate to="/my-booking" replace />} />
        <Route
          path="/service/completed/:bookingId"
          element={
            <PageTransition>
              <ProtectedRoute>
                <Suspense fallback={<PageLoader />}><ServiceCompleted /></Suspense>
              </ProtectedRoute>
            </PageTransition>
          }
        />
        <Route
          path="/my-booking"
          element={<Navigate to="/pesanan" replace />}
        />
        <Route
          path="/my-booking/:bookingId"
          element={
            <PageTransition>
              <ProtectedRoute>
                <Suspense fallback={<PageLoader />}><MyBooking /></Suspense>
              </ProtectedRoute>
            </PageTransition>
          }
        />
        <Route
          path="/payment/manual/:bookingId"
          element={
            <PageTransition>
              <ProtectedRoute>
                <Suspense fallback={<PageLoader />}><ManualPayment /></Suspense>
              </ProtectedRoute>
            </PageTransition>
          }
        />
        <Route
          path="/reminder-service"
          element={
            <PageTransition>
              <ProtectedRoute>
                <Suspense fallback={<PageLoader />}><ReminderService /></Suspense>
              </ProtectedRoute>
            </PageTransition>
          }
        />
        <Route
          path="/loyalty"
          element={
            <PageTransition>
              <ProtectedRoute>
                <Suspense fallback={<PageLoader />}><Loyalty /></Suspense>
              </ProtectedRoute>
            </PageTransition>
          }
        />
        <Route
          path="/cashback-history"
          element={
            <PageTransition>
              <ProtectedRoute>
                <Suspense fallback={<PageLoader />}>
                  <CashbackHistory />
                </Suspense>
              </ProtectedRoute>
            </PageTransition>
          }
        />
        <Route path="/referral" element={<Navigate to="/profile" replace />} />
        <Route path="/legal/:slug" element={<PageTransition><Suspense fallback={<PageLoader />}><LegalPage /></Suspense></PageTransition>} />
        <Route path="/review/:token" element={<PageTransition><Suspense fallback={<PageLoader />}><PublicReviewForm /></Suspense></PageTransition>} />
        <Route path="/t/:token" element={<PageTransition><Suspense fallback={<PageLoader />}><PublicBookingTracker /></Suspense></PageTransition>} />
        <Route path="/claim/:token" element={<PageTransition><Suspense fallback={<PageLoader />}><ClaimAccount /></Suspense></PageTransition>} />
        <Route path="/feedback" element={<PageTransition><Suspense fallback={<PageLoader />}><Feedback /></Suspense></PageTransition>} />
        <Route path="/update-center" element={<Navigate to="/" replace />} />
        <Route path="/spk" element={<Navigate to="/dashboard/spk/all" replace />} />
        <Route
          path="/spk/new"
          element={
            <PageTransition>
              <ProtectedRoute>
                <Suspense fallback={<PageLoader />}>
                  <SPKNewForm />
                </Suspense>
              </ProtectedRoute>
            </PageTransition>
          }
        />
        <Route
          path="/spk/:id"
          element={
            <PageTransition>
              <ProtectedRoute>
                <Suspense fallback={<PageLoader />}>
                  <SPKDetail />
                </Suspense>
              </ProtectedRoute>
            </PageTransition>
          }
        />
        <Route
          path="/spk/:id/print"
          element={<PageTransition><Suspense fallback={<PageLoader />}><SPKPrint /></Suspense></PageTransition>}
        />
        <Route
          path="/spk/:id/track"
          element={<PageTransition><Suspense fallback={<PageLoader />}><SPKPublicTracker /></Suspense></PageTransition>}
        />
        <Route
          path="/spk/:id/approve"
          element={
            <PageTransition>
              <ProtectedRoute>
                <Suspense fallback={<PageLoader />}>
                  <SPKCustomerApprove />
                </Suspense>
              </ProtectedRoute>
            </PageTransition>
          }
        />
        <Route
          path="/notifications"
          element={
            <PageTransition>
              <ProtectedRoute>
                <Suspense fallback={<PageLoader />}>
                  <NotificationCenter />
                </Suspense>
              </ProtectedRoute>
            </PageTransition>
          }
        />
        {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
        <Route path="*" element={<PageTransition><NotFound /></PageTransition>} />
      </Routes>
      </AnimatePresence>
      </VersionEnforcementGate>
      </SwipeBackProvider>
      <BottomNav />
      <InstallAppBanner />
      <NotificationBridge />
      <StandaloneNotifPrompt />
      <CookieConsentBanner />
      <MaintenanceGate />
      <CartSheetDialog />
    </>
  );
};

const App = () => (
  <HelmetProvider>
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
    <NavbarProvider>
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
          <AppContent />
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
    </NavbarProvider>
    </ThemeProvider>
  </QueryClientProvider>
  </HelmetProvider>
);

export default App;
