import { startTransition } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Home, User, ClipboardList, LayoutGrid, MapPin, Plus } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLoginDialog } from "@/contexts/LoginDialogContext";
import { MotionConfig, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

/** Pegas ringan untuk kapsul aktif & lebar tab (±0,3 detik). */
const dockSpring = { type: "spring", stiffness: 520, damping: 42, mass: 0.8 } as const;

const BottomNav = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { openLoginDialog } = useLoginDialog();

  const scrollToTop = () => {
    const homeScroll = document.querySelector<HTMLElement>('[data-home-scroll]');
    if (homeScroll && window.innerWidth < 1024) {
      homeScroll.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };
  const goTo = (path: string) => {
    if (location.pathname === path) {
      scrollToTop();
    } else {
      // Render halaman baru tanpa memblok animasi kapsul di menu bawah.
      startTransition(() => navigate(path));
      // ensure new page starts at top
      requestAnimationFrame(scrollToTop);
    }
  };
  const goToAuthAware = (path: string) => {
    if (!user) {
      openLoginDialog(path);
      return;
    }
    goTo(path);
  };

  // Hide on pages with their own focused flow or sticky action bar.
  if (
    ["/auth", "/reset-password"].includes(location.pathname) ||
    location.pathname.startsWith("/dashboard") ||
    location.pathname === "/booking" ||
    location.pathname.startsWith("/booking/") ||
    location.pathname.startsWith("/katalog/") ||
    location.pathname === "/spk" ||
    location.pathname.startsWith("/spk/")
  ) return null;

  const tabs = [
    {
      label: "Beranda",
      icon: Home,
      path: "/",
      active: location.pathname === "/",
      onClick: () => goTo("/"),
    },
    {
      label: "Katalog",
      icon: LayoutGrid,
      path: "/katalog",
      active: location.pathname === "/katalog",
      onClick: () => goTo("/katalog"),
    },
    {
      label: "Servis",
      icon: ClipboardList,
      path: "/pesanan",
      active: location.pathname === "/pesanan",
      onClick: () => goToAuthAware("/pesanan"),
      shine: false,
    },
    {
      label: "Cabang",
      icon: MapPin,
      path: "/cabang",
      active: location.pathname === "/cabang",
      onClick: () => goTo("/cabang"),
    },
    {
      label: "Akun",
      icon: User,
      path: "/profile",
      active: location.pathname === "/profile",
      onClick: () => goToAuthAware("/profile"),
    },
  ];

  return (
    <MotionConfig reducedMotion="user">
    <nav
      aria-label="Navigasi utama"
      className="light fixed left-3 right-3 z-50 flex items-center gap-2 md:hidden"
      style={{ bottom: "max(8px, calc(env(safe-area-inset-bottom, 0px) - 12px))" }}
    >
      <div className="lg-dock relative flex h-[60px] min-w-0 flex-1 items-center justify-between rounded-full !border-background/70 !bg-background/80 !bg-none px-1 !shadow-sm transform-gpu">
        {tabs.map((tab) => (
          <Button
            variant="ghost"
            size="icon"
            key={tab.path}
            onClick={tab.onClick}
            type="button"
            aria-label={tab.label}
            aria-current={tab.active ? "page" : undefined}
            className={cn(
              "relative h-[50px] min-w-[44px] flex-1 gap-1 rounded-full bg-transparent px-0 text-foreground transition-colors duration-200 motion-reduce:transform-none",
              tab.active
                ? "flex-[2.1] px-2 hover:bg-transparent"
                : "hover:bg-muted/50"
            )}
          >
            {tab.active && (
              <motion.span layoutId="dock-active" transition={dockSpring} aria-hidden="true" className="absolute inset-0 rounded-full bg-foreground/10" />
            )}
            <motion.span layout="position" transition={dockSpring} className="relative flex shrink-0">
              <tab.icon className="!h-[22px] !w-[22px] shrink-0" strokeWidth={2} fill={tab.active && tab.path === "/" ? "currentColor" : "none"} />
            </motion.span>
            {tab.active && (
              <motion.span
                layout="position"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ ...dockSpring, opacity: { duration: 0.2, delay: 0.08 } }}
                className="relative min-w-0 truncate text-small font-semibold"
              >
                {tab.label}
              </motion.span>
            )}
          </Button>
        ))}
      </div>
      <Button
        variant="ghost"
        size="icon"
        type="button"
        aria-label="Booking"
        onClick={() => goToAuthAware("/booking")}
        className="h-[60px] w-[60px] shrink-0 rounded-full bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 motion-reduce:transform-none"
      >
        <Plus className="!h-[30px] !w-[30px]" strokeWidth={1.8} />
      </Button>
    </nav>
    </MotionConfig>
  );
};

export default BottomNav;
