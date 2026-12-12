import { useNavigate, useLocation } from "react-router-dom";
import { CalendarCheck, Home, User, ClipboardList, LayoutGrid } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLoginDialog } from "@/contexts/LoginDialogContext";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

const BottomNav = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { openLoginDialog } = useLoginDialog();

  const goTo = (path: string) => {
    if (location.pathname === path) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      navigate(path);
      // ensure new page starts at top
      requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "smooth" }));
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
      label: "Booking",
      icon: CalendarCheck,
      path: "/booking",
      active: location.pathname === "/booking",
      onClick: () => goToAuthAware("/booking"),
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
      label: "Akun",
      icon: User,
      path: "/profile",
      active: location.pathname === "/profile",
      onClick: () => goToAuthAware("/profile"),
    },
  ];

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 md:hidden border-t border-black/[0.07] bg-[#FCFBF8]/95 px-2 pb-[max(8px,env(safe-area-inset-bottom,0px))] pt-2 text-[#1B1C1E] shadow-[0_-8px_32px_rgba(20,20,20,0.06)] backdrop-blur-xl"
    >
      <div className="relative mx-auto flex h-[58px] max-w-lg items-center justify-around">
        {tabs.map((tab) => (
          <button
            key={tab.path}
            onClick={tab.onClick}
            type="button"
            aria-label={tab.label}
            aria-current={tab.active ? "page" : undefined}
            className={cn(
              "relative flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-2xl transition-colors duration-200 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 motion-reduce:transform-none",
              tab.active
                ? "text-[#C90000]"
                : "text-[#7A7C80]"
            )}
          >
            {tab.active && (
              <motion.span
                layoutId="bottom-nav-indicator"
                className="absolute top-0 h-[3px] w-7 rounded-full bg-[#C90000]"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            <tab.icon className="h-[19px] w-[19px] shrink-0" strokeWidth={tab.active ? 2.35 : 1.9} />
            <span className={cn("text-[10px] leading-none", tab.active ? "font-bold" : "font-medium")}>{tab.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
};

export default BottomNav;
