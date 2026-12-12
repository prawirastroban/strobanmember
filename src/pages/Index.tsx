import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import WhyChooseUs from "@/components/WhyChooseUs";
import ServiceCatalog from "@/components/ServiceCatalog";
import StatsBanner from "@/components/StatsBanner";
import MobileHomeHeader from "@/components/mobile/home/MobileHomeHeader";
import PromoCarousel from "@/components/mobile/PromoCarousel";
import LoyaltyTierCard from "@/components/mobile/home/LoyaltyTierCard";
import ServiceCategoryGrid from "@/components/mobile/home/ServiceCategoryGrid";
import HomeRecommendations from "@/components/mobile/home/HomeRecommendations";
import PushNotificationManager from "@/components/PushNotificationManager";
import PromoPopupManager from "@/components/PromoPopupManager";

import { useAuth } from "@/contexts/AuthContext";
import { Navigate } from "react-router-dom";

const Index = () => { 
  const { user, loading } = useAuth();
  const isPhone = typeof window !== "undefined" && window.matchMedia("(max-width: 1023px)").matches;

  // HP: belum masuk langsung ke layar Masuk (keputusan Pram, 7 Des 2026).
  if (isPhone && !loading && !user) return <Navigate to="/auth" replace />;

  return (
    <div className="min-h-screen bg-[#F3F1EC] pb-[calc(6rem+env(safe-area-inset-bottom,0px))] md:bg-background md:pb-0">
      <Navbar homeHero hideMobileHeader />
      <main id="main">
      {/* Desktop hero (hidden on mobile/tablet) */}
      <div className="hidden lg:block">
        <Hero />
      </div>

      {/* Mobile/tablet homepage — Urban-style booking flow */}
      <div className="home-canvas min-h-screen lg:hidden" style={{ maxWidth: "100vw", overflowX: "hidden" }}>
        <MobileHomeHeader />
        <ServiceCategoryGrid />
        <PromoCarousel />
        {user && <LoyaltyTierCard />}
        {user && <HomeRecommendations />}
      </div>

      {!user && (
        <div className="hidden lg:block">
          <StatsBanner />
          <ServiceCatalog />
          <WhyChooseUs />
        </div>
      )}

      {user && (
        <>
          <div className="hidden lg:block">
            <ServiceCatalog />
          </div>
        </>
      )}

      {user && <PushNotificationManager />}
      <PromoPopupManager />
      </main>
    </div>
  );
};

export default Index;
