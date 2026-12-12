import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Home, LayoutDashboard, LogOut, Menu, Moon, ReceiptText } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useUserRole } from "@/hooks/useUserRole";
import { useTheme } from "@/contexts/ThemeContext";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const MobileNav = () => {
  const [open, setOpen] = useState(false);
  const [showSignOutDialog, setShowSignOutDialog] = useState(false);
  const { signOut } = useAuth();
  const { isAdminOrStaff, isLoading } = useUserRole();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  if (isLoading || !isAdminOrStaff) return null;

  const handleSignOut = async () => {
    setOpen(false);
    setShowSignOutDialog(false);
    await signOut();
    localStorage.clear();
    sessionStorage.clear();
    navigate("/");
    window.location.reload();
  };

  return (
    <>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="glass-icon-btn md:hidden h-[40px] w-[40px]" aria-label="Menu panel">
            <Menu className="!h-[20px] !w-[20px]" />
          </Button>
        </SheetTrigger>
        <SheetContent
          side="left"
          className="flex w-[300px] flex-col p-0"
          style={{
            paddingTop: "max(28px, env(safe-area-inset-top))",
            paddingBottom: "max(16px, env(safe-area-inset-bottom))",
          }}
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Menu internal</SheetTitle>
          </SheetHeader>
          <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-4 pb-6">
            <Button
              variant="ghost"
              className="h-11 justify-start gap-3 rounded-xl px-3"
              onClick={() => { setOpen(false); navigate("/"); }}
            >
              <Home className="h-4 w-4" />
              Beranda
            </Button>
            <Button
              variant="ghost"
              className="h-11 justify-start gap-3 rounded-xl px-3"
              onClick={() => { setOpen(false); navigate("/pricelist"); }}
            >
              <ReceiptText className="h-4 w-4" />
              Pricelist
            </Button>
            <Button
              variant="ghost"
              className="h-11 justify-start gap-3 rounded-xl px-3"
              onClick={() => { setOpen(false); navigate("/dashboard"); }}
            >
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </Button>
            <div className="flex h-11 items-center justify-between rounded-xl px-3">
              <div className="flex items-center gap-3 text-sm font-medium">
                <Moon className="h-4 w-4" />
                Mode gelap
              </div>
              <Switch checked={theme === "dark"} onCheckedChange={toggleTheme} aria-label="Mode gelap" />
            </div>
            <div className="mt-2 border-t border-border pt-4">
              <Button
                variant="ghost"
                onClick={() => setShowSignOutDialog(true)}
                className="h-11 w-full justify-start gap-3 text-[#D60000] hover:bg-[#D60000]/10 hover:text-[#B80000]"
              >
                <LogOut className="h-4 w-4" />
                Keluar
              </Button>
            </div>
          </nav>
        </SheetContent>
      </Sheet>

      <AlertDialog open={showSignOutDialog} onOpenChange={setShowSignOutDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Keluar dari akun?</AlertDialogTitle>
            <AlertDialogDescription>Anda akan keluar dari sesi saat ini.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={handleSignOut}>Keluar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default MobileNav;
