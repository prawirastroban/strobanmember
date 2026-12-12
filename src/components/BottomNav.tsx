import { useNavigate, useLocation } from "react-router-dom";
import { CalendarCheck, Home, User, ClipboardList, LayoutGrid } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLoginDialog } from "@/contexts/LoginDialogContext";
import { cn } from "@/lib/utils";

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
      className="fixed left-6 right-6 z-50 mx-auto max-w-md md:hidden overflow-hidden rounded-[34px] bg-[rgba(26,29,35,0.78)] text-white shadow-[0_12px_30px_rgba(26,29,35,0.25)] backdrop-blur-xl"
      style={{ bottom: "max(24px, calc(env(safe-area-inset-bottom, 0px) + 16px))" }}
    >
      <div className="relative flex h-[68px] items-center justify-between px-3.5">
        {tabs.map((tab) => (
          <button
            key={tab.path}
            onClick={tab.onClick}
            type="button"
            aria-label={tab.label}
            aria-current={tab.active ? "page" : undefined}
            className={cn(
              "relative flex h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 motion-reduce:transform-none",
              tab.active
                ? "bg-[#D60000] px-3.5 text-white"
                : "w-[44px] text-white/75 hover:text-white"
            )}
          >
            <tab.icon className="h-5 w-5 shrink-0" strokeWidth={2} />
            {tab.active && <span className="text-[12px] font-semibold">{tab.label}</span>}
          </button>
        ))}
      </div>
    </nav>
  );
};

export default BottomNav;
