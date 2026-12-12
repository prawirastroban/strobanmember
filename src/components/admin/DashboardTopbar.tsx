import { X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { useDashboardTabs } from "@/contexts/DashboardTabsContext";
import { cn } from "@/lib/utils";
import { SidebarTrigger } from "@/components/ui/sidebar";

interface Props {
  title: string;
}

const DashboardTopbar = ({ title }: Props) => {
  const navigate = useNavigate();
  const { tabs, activePath, openTab, closeTab } = useDashboardTabs();

  // Register current page as a tab on mount / title change
  useEffect(() => {
    openTab({ path: activePath, title });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePath, title]);

  return (
    <div className="sticky top-0 z-30 flex h-12 shrink-0 items-center gap-2 overflow-hidden border-b border-black/[0.06] bg-[#F8F7F3]/90 px-2 backdrop-blur-md sm:px-4">
      <SidebarTrigger className="shrink-0 h-11 w-11 md:h-9 md:w-9" aria-label="Buka/tutup menu samping" />
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar flex-1 min-w-0">
        {tabs.map((tab) => {
          const isActive = tab.path === activePath;
          return (
            <div
              key={tab.path}
              className={cn(
                "group flex h-8 shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3 text-xs font-semibold transition-colors sm:text-[12px]",
                isActive
                  ? "bg-[#191A1D] text-white shadow-sm"
                  : "bg-transparent text-[#74756F] hover:bg-black/[0.04]"
              )}
              onClick={() => navigate(tab.path)}
            >
              <span className="truncate max-w-[140px] sm:max-w-[180px]">{tab.title}</span>
              {tabs.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); closeTab(tab.path); }}
                  className={cn(
                    "rounded-sm p-0.5 transition-opacity",
                    isActive ? "hover:bg-white/20 opacity-90" : "hover:bg-black/10 opacity-60 group-hover:opacity-100",
                  )}
                  aria-label={`Close ${tab.title}`}
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default DashboardTopbar;
