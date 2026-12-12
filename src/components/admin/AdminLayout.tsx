import { SidebarProvider } from "@/components/ui/sidebar";
import AdminSidebar from "./AdminSidebar";
import Navbar from "@/components/Navbar";
import DashboardTopbar from "./DashboardTopbar";
import { DashboardTabsProvider } from "@/contexts/DashboardTabsContext";
import Breadcrumbs from "./drill/Breadcrumbs";
import AppVersionBadge from "@/components/AppVersionBadge";

interface AdminLayoutProps {
  children: React.ReactNode;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  /** Detail pages provide their own specific main heading. */
  showPageHeading?: boolean;
}

const AdminLayout = ({ children, title, description, actions, showPageHeading = true }: AdminLayoutProps) => {
  return (
    <div className="h-[100dvh] bg-[#F1F0EC] flex flex-col overflow-hidden">
      <div className="shrink-0">
        <Navbar />
      </div>
      <SidebarProvider>
        <DashboardTabsProvider>
          <div className="flex-1 flex w-full overflow-hidden min-h-0">
            <AdminSidebar />
            <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-[#F1F0EC]">
              <DashboardTopbar title={title} />
              <div className="px-4 md:px-7 pt-4 pb-3 shrink-0 space-y-2">
                <Breadcrumbs />
                {showPageHeading && (
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h1 className="text-xl md:text-[1.65rem] font-bold tracking-[-0.035em] text-[#191A1D]">{title}</h1>
                      {description && <p className="text-xs text-[#74756F] mt-1">{description}</p>}
                    </div>
                    {actions && <div className="shrink-0 pt-0.5">{actions}</div>}
                  </div>
                )}
                {!showPageHeading && actions && (
                  <div className="flex justify-end">{actions}</div>
                )}
              </div>
              <main data-dashboard-content className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain animate-in fade-in duration-200">
                <div className="p-3 md:px-7 md:py-5 pb-32 md:pb-24">
                  {children}
                </div>
                <footer className="px-4 md:px-7 py-4 border-t border-black/[0.06] flex items-center justify-between text-[10px] text-[#85857F]">
                  <span>© {new Date().getFullYear()} Bengkel Mobil Stroban Service</span>
                  <AppVersionBadge variant="inline" />
                </footer>
              </main>
            </div>
          </div>
        </DashboardTabsProvider>
      </SidebarProvider>
    </div>
  );
};

export default AdminLayout;
