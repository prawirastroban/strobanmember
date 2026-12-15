import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { parseLoyaltyTierSummary, parsePointsBarPercent, type LoyaltyTierSummary } from "@/lib/loyaltyTier";

interface LoyaltyTierData {
  balance: number;
  tier: LoyaltyTierSummary;
  /** Isi bar saldo poin (0–100) dari server; null bila gagal dimuat. */
  pointsBarPercent: number | null;
}

export function useLoyaltyTier() {
  const { user } = useAuth();
  const [data, setData] = useState<LoyaltyTierData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    if (!user) {
      setData(null);
      setError(null);
      setLoading(false);
      return;
    }

    const load = async () => {
      setLoading(true);
      setError(null);
      const [tierResult, balanceResult, barResult] = await Promise.all([
        supabase.rpc("get_my_loyalty_tier"),
        supabase.from("loyalty_points").select("total_points").eq("user_id", user.id).maybeSingle(),
        supabase.rpc("get_my_points_bar"),
      ]);

      if (!active) return;
      if (tierResult.error || balanceResult.error) {
        const message = tierResult.error?.message ?? balanceResult.error?.message ?? "Data loyalty gagal dimuat.";
        console.error("[useLoyaltyTier] gagal memuat data", message);
        setData(null);
        setError(message);
        setLoading(false);
        return;
      }

      const tier = parseLoyaltyTierSummary(tierResult.data);
      if (!tier) {
        const message = "Data tier tidak valid.";
        console.error("[useLoyaltyTier] respons tier tidak sesuai format");
        setData(null);
        setError(message);
        setLoading(false);
        return;
      }

      const pointsBarPercent = barResult.error ? null : parsePointsBarPercent(barResult.data);
      if (pointsBarPercent === null) {
        console.error("[useLoyaltyTier] bar poin gagal dimuat", barResult.error?.message ?? "format tidak valid");
      }

      setData({ balance: balanceResult.data?.total_points ?? 0, tier, pointsBarPercent });
      setLoading(false);
    };

    void load();
    const channel = supabase
      .channel(`loyalty-tier-${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "loyalty_points", filter: `user_id=eq.${user.id}` }, () => { void load(); })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "loyalty_transactions", filter: `user_id=eq.${user.id}` }, () => { void load(); })
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [attempt, user]);

  return { data, loading, error, retry };
}
