import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Loader2, Save, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import {
  DEFAULT_LOYALTY_TIER_CONFIG,
  MAX_BALANCE_BAR_TARGET,
  isValidBalanceBarTarget,
  pointsBarPercent,
  LOYALTY_TIER_COLORS,
  LOYALTY_TIER_SETTING_KEY,
  parseLoyaltyTierConfig,
  serializeLoyaltyTierConfig,
  type LoyaltyTierCode,
  type LoyaltyTierConfig,
} from "@/lib/loyaltyTier";
import { toast } from "sonner";

const TIER_LABELS: Record<LoyaltyTierCode, string> = {
  silver: "Silver",
  gold: "Gold",
  diamond: "Diamond",
};

const DEFAULT_BENEFITS = Object.fromEntries(
  DEFAULT_LOYALTY_TIER_CONFIG.tiers.map((tier) => [tier.code, tier.benefits.join(", ")]),
) as Record<LoyaltyTierCode, string>;

const LoyaltyTierSettings = () => {
  const { user } = useAuth();
  const [config, setConfig] = useState<LoyaltyTierConfig>(DEFAULT_LOYALTY_TIER_CONFIG);
  const [benefitText, setBenefitText] = useState(DEFAULT_BENEFITS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadConfig = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: loadError } = await supabase
      .from("app_settings")
      .select("value")
      .eq("key", LOYALTY_TIER_SETTING_KEY)
      .maybeSingle();

    if (loadError) {
      console.error("[LoyaltyTierSettings] gagal memuat konfigurasi", loadError);
      setError("Pengaturan tier gagal dimuat.");
      setLoading(false);
      return;
    }

    if (!data) {
      setConfig(DEFAULT_LOYALTY_TIER_CONFIG);
      setBenefitText(DEFAULT_BENEFITS);
      setLoading(false);
      return;
    }

    const parsed = parseLoyaltyTierConfig(data.value);
    if (!parsed) {
      console.error("[LoyaltyTierSettings] format konfigurasi tidak valid");
      setError("Pengaturan tier tidak valid.");
      setLoading(false);
      return;
    }

    setConfig(parsed);
    setBenefitText(
      Object.fromEntries(parsed.tiers.map((tier) => [tier.code, tier.benefits.join(", ")])) as Record<
        LoyaltyTierCode,
        string
      >,
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadConfig();
  }, [loadConfig]);

  const updateTier = (code: LoyaltyTierCode, changes: Partial<LoyaltyTierConfig["tiers"][number]>) => {
    setConfig((current) => ({
      ...current,
      tiers: current.tiers.map((tier) => (tier.code === code ? { ...tier, ...changes } : tier)),
    }));
  };

  const saveConfig = async () => {
    const gold = config.tiers.find((tier) => tier.code === "gold");
    const diamond = config.tiers.find((tier) => tier.code === "diamond");
    if (
      !gold ||
      !diamond ||
      !Number.isInteger(gold.minPoints) ||
      !Number.isInteger(diamond.minPoints) ||
      gold.minPoints < 1 ||
      gold.minPoints > 999999998 ||
      diamond.minPoints <= gold.minPoints ||
      diamond.minPoints > 999999999
    ) {
      toast.error("Ambang poin harus bilangan bulat berurutan.");
      return;
    }
    if (!isValidBalanceBarTarget(config.balanceBarTarget)) {
      toast.error("Target poin bar harus bilangan bulat minimal 1.");
      return;
    }

    const savedConfig: LoyaltyTierConfig = {
      balanceBarTarget: config.balanceBarTarget,
      tiers: config.tiers.map((tier) => ({
        ...tier,
        benefits: benefitText[tier.code]
          .split(",")
          .map((benefit) => benefit.trim())
          .filter(Boolean),
      })),
    };

    setSaving(true);
    const { error: saveError } = await supabase.from("app_settings").upsert(
      {
        key: LOYALTY_TIER_SETTING_KEY,
        value: serializeLoyaltyTierConfig(savedConfig),
        updated_by: user?.id ?? null,
      },
      { onConflict: "key" },
    );
    setSaving(false);

    if (saveError) {
      toast.error("Pengaturan tier gagal disimpan.", { description: saveError.message });
      return;
    }

    setConfig(savedConfig);
    setBenefitText(
      Object.fromEntries(savedConfig.tiers.map((tier) => [tier.code, tier.benefits.join(", ")])) as Record<
        LoyaltyTierCode,
        string
      >,
    );
    toast.success("Pengaturan tier tersimpan.");
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings2 className="h-5 w-5 text-primary" />
          Pengaturan Tier Member
        </CardTitle>
        <CardDescription>
          Tier memakai poin yang didapat selama 12 bulan.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : error ? (
          <div className="space-y-3 rounded-xl border border-destructive/30 p-4">
            <p className="flex items-center gap-2 text-sm text-destructive">
              <AlertCircle className="h-4 w-4" /> {error}
            </p>
            <Button type="button" variant="outline" onClick={() => void loadConfig()}>
              Coba lagi
            </Button>
          </div>
        ) : (
          <>
            <div className="grid gap-3 md:grid-cols-3">
              {config.tiers.map((tier) => (
                <section key={tier.code} className="space-y-3 rounded-xl border p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className="rounded-full px-3 py-1 text-sm font-semibold text-white"
                      style={{ backgroundColor: tier.color }}
                    >
                      {TIER_LABELS[tier.code]}
                    </span>
                    <div className="space-y-1">
                      <Label htmlFor={`tier-color-${tier.code}`}>Warna badge</Label>
                      <select
                        id={`tier-color-${tier.code}`}
                        value={tier.color}
                        onChange={(event) => updateTier(tier.code, { color: event.target.value })}
                        className="h-[3.125rem] rounded-full border border-input bg-background px-4 text-sm"
                      >
                        {LOYALTY_TIER_COLORS.map((color) => (
                          <option key={color} value={color}>{color}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {tier.code === "silver" ? (
                    <p className="text-sm text-muted-foreground">Semua member mulai dari Silver.</p>
                  ) : (
                    <div className="space-y-1">
                      <Label htmlFor={`tier-points-${tier.code}`}>Poin minimum</Label>
                      <Input
                        id={`tier-points-${tier.code}`}
                        type="number"
                        min={tier.code === "gold" ? 1 : (config.tiers[1]?.minPoints ?? 1) + 1}
                        max={tier.code === "gold" ? 999999998 : 999999999}
                        step={1}
                        value={tier.minPoints}
                        onChange={(event) => updateTier(tier.code, { minPoints: Number(event.target.value) })}
                        className="h-[3.125rem] rounded-full px-4"
                      />
                    </div>
                  )}

                  <div className="space-y-1">
                    <Label htmlFor={`tier-benefits-${tier.code}`}>Manfaat (opsional)</Label>
                    <Input
                      id={`tier-benefits-${tier.code}`}
                      value={benefitText[tier.code]}
                      onChange={(event) =>
                        setBenefitText((current) => ({ ...current, [tier.code]: event.target.value }))
                      }
                      placeholder="Pisahkan dengan koma"
                      className="h-[3.125rem] rounded-full px-4"
                    />
                  </div>
                </section>
              ))}
            </div>

            <section className="space-y-3 rounded-xl border p-4">
              <div className="space-y-1">
                <Label htmlFor="balance-bar-target">Target poin bar</Label>
                <Input
                  id="balance-bar-target"
                  type="number"
                  min={1}
                  max={MAX_BALANCE_BAR_TARGET}
                  step={1}
                  value={config.balanceBarTarget}
                  onChange={(event) =>
                    setConfig((current) => ({ ...current, balanceBarTarget: Number(event.target.value) }))
                  }
                  className="h-[3.125rem] rounded-full px-4 md:max-w-xs"
                />
              </div>
              <p className="text-sm text-muted-foreground">
                Bar merah di kartu akun Beranda terisi penuh saat saldo Poin pelanggan mencapai angka ini.
                {isValidBalanceBarTarget(config.balanceBarTarget) &&
                  ` Contoh: saldo ${Math.round(config.balanceBarTarget / 2).toLocaleString("id-ID")} poin mengisi ${pointsBarPercent(Math.round(config.balanceBarTarget / 2), config.balanceBarTarget).toLocaleString("id-ID")}% bar.`}
              </p>
            </section>

            <div className="flex justify-end">
              <Button type="button" onClick={saveConfig} disabled={saving} className="h-[3.125rem] gap-2 rounded-full px-4">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Simpan
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default LoyaltyTierSettings;
