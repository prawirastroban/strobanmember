import { useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/i18n/LanguageContext";
import { Button } from "@/components/ui/button";
import { ShoppingBag } from "lucide-react";
import { useLocation } from "react-router-dom";
import { useLoginDialog } from "@/contexts/LoginDialogContext";
import MobileNav from "./MobileNav";
import DesktopSidebar from "./DesktopSidebar";
import NotificationBell from "./NotificationBell";
import PullToRefresh from "./PullToRefresh";
import { useEffect } from "react";
import { useBranding } from "@/hooks/useBranding";
import { useCart } from "@/contexts/CartContext";
import { useCartDialog } from "@/contexts/CartDialogContext";

const Navbar = ({
  homeHero = false,
  redHeader = true,
  hideMobileHeader = false,
  mobileSearchSlot,
  headerActions,
}: {
  homeHero?: boolean;
  redHeader?: boolean;
  hideMobileHeader?: boolean;
  mobileSearchSlot?: ReactNode;
  headerActions?: ReactNode;
}) => {
  homeHero = homeHero || redHeader;
  const { user } = useAuth();
  const { logoLight, brandName } = useBranding();
  const { openLoginDialog } = useLoginDialog();
  const { count: cartCount } = useCart();
  // Angka keranjang "membal" hanya saat bertambah (bukan saat halaman pertama tampil).
  const prevCartCount = useRef(cartCount);
  const cartBumped = cartCount > prevCartCount.current;
  useEffect(() => { prevCartCount.current = cartCount; }, [cartCount]);
  const { openCart } = useCartDialog();
  const navigate = useNavigate();
  const location = useLocation();
  const neutralHomeHeader = homeHero;
  const neutralDesktopHeader = homeHero && (Boolean(headerActions) || location.pathname === "/" || location.pathname === "/katalog" || location.pathname === "/pesanan" || location.pathname === "/cabang" || location.pathname === "/profile");
  const { t } = useLanguage();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = (event?: Event) => {
      if (event?.target instanceof Element && !event.target.matches('[data-home-scroll]')) return;
      const homeScroll = document.querySelector<HTMLElement>('[data-home-scroll]');
      const s = (homeScroll && window.innerWidth < 1024 ? homeScroll.scrollTop : window.scrollY) > 10;
      // Event scroll datang tiap frame; kerja berat di bawah (getComputedStyle, atribut <html>) hanya saat status berubah.
      if (s === lastScrolled) return;
      lastScrolled = s;
      setScrolled(s);
      // iOS: hindari bilah blur merah di atas konten putih saat digulir
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta && window.innerWidth < 1024) {
        const background = getComputedStyle(document.documentElement).getPropertyValue("--background").trim();
        const homeSurface = getComputedStyle(document.documentElement).getPropertyValue("--home-header-surface").trim();
        meta.setAttribute("content", neutralHomeHeader ? homeSurface || `hsl(${background})` : "#D60000");
      }
      document.documentElement.dataset.scrolled = s ? "true" : "false";
    };
    let lastScrolled: boolean | null = null;
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    return () => window.removeEventListener("scroll", onScroll, true);
  }, [neutralHomeHeader]);

  return (
    <>
    {/* Spacer to offset fixed navbar height (incl. safe-area for notch/status bar on Android edge-to-edge) */}
    <div
      aria-hidden
      className={`${hideMobileHeader ? "hidden lg:block" : ""} ${homeHero ? `${neutralHomeHeader ? "home-neutral-spacer" : "max-lg:bg-primary"} home-hero-spacer` : ""}`}
      style={homeHero ? undefined : { height: "calc(3.5rem + env(safe-area-inset-top))" }}
    />
    <nav
      className={`stroban-mobile-header ${hideMobileHeader ? "hidden lg:flex" : homeHero ? "fixed" : "fixed max-lg:absolute"} fixed top-0 inset-x-0 z-50 border-b border-border/60 transition-colors duration-300 ${
        scrolled && !neutralDesktopHeader
          ? "bg-background/95 lg:backdrop-blur-xl shadow-sm"
          : "bg-background"
      } ${homeHero ? "home-hero-nav max-lg:home-red-bg max-lg:border-b-0 max-lg:shadow-none max-lg:backdrop-blur-none" : ""} ${neutralHomeHeader ? "home-neutral-header" : ""} pt-[env(safe-area-inset-top)]`}
    >
      <div className="container mx-auto px-4">
        <div className={`flex items-center justify-between h-14 gap-2 lg:gap-3 py-0 ${homeHero ? "max-lg:h-[58px]" : ""}`}>
          {headerActions ?? (<>
          <div className="flex min-w-0 flex-1 items-center gap-2 lg:flex-none lg:shrink-0">
            <DesktopSidebar />
            {mobileSearchSlot ? (
              <>
                <div className="min-w-0 flex-1 lg:hidden">{mobileSearchSlot}</div>
                <button
                  onClick={() => navigate("/")}
                  aria-label="Beranda"
                  className="hidden items-center gap-2 hover:opacity-80 transition-opacity lg:flex"
                >
                  <img src={logoLight} alt={brandName} className="h-7 w-auto object-contain" />
                </button>
              </>
            ) : (
              <button
                onClick={() => navigate("/")}
                aria-label="Beranda"
                className="flex items-center gap-2 hover:opacity-80 transition-opacity"
              >
                <img src={logoLight} alt={brandName} className="h-7 w-auto object-contain hidden sm:block" />
                <img src={logoLight} alt={brandName} className={`h-5 w-auto object-contain sm:hidden ${neutralHomeHeader ? "brightness-0 dark:invert" : homeHero ? "brightness-0 invert" : ""}`} />
              </button>
            )}
          </div>

          <div className="hidden flex-1 lg:block" />

          <div
            data-scrolled={scrolled ? "true" : "false"}
            className="nav-icon-cluster flex shrink-0 items-center gap-2 max-lg:relative max-lg:z-[55]"
          >
            {!location.pathname.startsWith("/dashboard") && (
              <button
                type="button"
                onClick={openCart}
                aria-label={cartCount > 0 ? `Keranjang, ${cartCount} layanan` : "Keranjang"}
                title="Keranjang"
                className="glass-icon-btn relative h-[40px] w-[40px]"
              >
                <ShoppingBag className="h-[20px] w-[20px]" />
                {cartCount > 0 && (
                  <span className="absolute top-0 right-0 text-small font-normal leading-none tabular-nums">
                    <span key={cartCount} className={cartBumped ? "cart-badge-bump" : undefined}>
                      {cartCount > 9 ? "9+" : cartCount}
                    </span>
                  </span>
                )}
              </button>
            )}
            {user && <NotificationBell />}
            {!user && (
              <Button onClick={() => openLoginDialog()} className="hidden md:flex">
                {t.common.signIn}
              </Button>
            )}
            <MobileNav />
          </div>
          </>)}
        </div>
      </div>
    </nav>
    <PullToRefresh />
    </>
  );
};

export default Navbar;
