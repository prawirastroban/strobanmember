import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

/**
 * Akun pelanggan yang sudah digabung ke akun WhatsApp (migrasi 0025, 8 Des 2026)
 * tidak dipakai lagi: keluarkan dan arahkan masuk lewat WhatsApp, supaya data
 * baru tidak tercecer lagi di akun lama.
 */
export default function MergedAccountGuard() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      // Kolom merged_into baru; tipe Supabase belum diperbarui.
      const { data } = await (supabase.from("profiles") as any)
        .select("merged_into")
        .eq("id", user.id)
        .maybeSingle();
      if (cancelled || !data?.merged_into) return;
      await signOut();
      toast({
        title: "Akun ini sudah digabung",
        description: "Riwayat servis dan poin Anda sudah dipindah ke akun WhatsApp. Masuk lagi lewat WhatsApp dengan nomor yang sama.",
      });
      navigate("/auth", { replace: true });
    })();
    return () => {
      cancelled = true;
    };
    // Cukup sekali per akun yang masuk.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  return null;
}
