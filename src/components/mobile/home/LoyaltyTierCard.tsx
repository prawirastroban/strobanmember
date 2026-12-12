import { AlertCircle, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useLoyaltyTier } from "@/hooks/useLoyaltyTier";

const formatPoints = (points: number) => new Intl.NumberFormat("id-ID").format(points);

const LoyaltyTierCard = () => {
  const { user } = useAuth();
  const { data, loading, error, retry } = useLoyaltyTier();

  if (!user) return null;

  if (loading) {
    return (
      <section aria-label="Memuat poin dan tier" className="mx-5 mt-5 space-y-3 rounded-[18px] bg-white p-4 shadow-[0_2px_8px_rgba(26,29,35,0.06)]">
        <div className="h-4 w-28 animate-pulse rounded bg-[#F1F2F4]" />
        <div className="h-6 w-20 animate-pulse rounded bg-[#F1F2F4]" />
        <div className="h-2 w-full animate-pulse rounded bg-[#F1F2F4]" />
      </section>
    );
  }

  if (error || !data) {
    return (
      <section className="mx-5 mt-5 rounded-[18px] bg-white p-4 shadow-[0_2px_8px_rgba(26,29,35,0.06)]">
        <div className="flex items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-sm text-[#4B515C]">
            <AlertCircle className="h-4 w-4 text-[#D60000]" />
            Poin gagal dimuat
          </p>
          <Button type="button" variant="outline" onClick={retry} className="h-[3.125rem] rounded-full px-4">
            Coba lagi
          </Button>
        </div>
      </section>
    );
  }

  if (data.balance <= 0 && data.tier.earnedPoints12m <= 0 && data.tier.tier === "silver") return null;

  const { tier } = data;
  return (
    <section className="mx-5 mt-5 rounded-[18px] bg-white p-4 shadow-[0_2px_8px_rgba(26,29,35,0.06)]">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-[#5C6370]">
            <Star className="h-3.5 w-3.5 text-[#5C6370]" />
            Poin &amp; tier
          </p>
          <p className="mt-1.5 text-[1.75rem] font-bold leading-none tabular-nums text-[#1A1D23]">
            {formatPoints(data.balance)} <span className="text-sm font-medium normal-case tracking-normal text-[#5C6370]">poin</span>
          </p>
        </div>
        <span
          className="shrink-0 rounded-full px-3 py-1 text-xs font-semibold text-white"
          style={{ backgroundColor: tier.color }}
        >
          {tier.tierName}
        </span>
      </div>

      {tier.benefits.length > 0 && (
        <p
          className="mt-2 line-clamp-1 text-xs text-[#4B515C]"
          title={tier.benefits.join(" · ")}
          aria-label={tier.benefits.join(" · ")}
        >
          {tier.benefits.join(" · ")}
        </p>
      )}

      <div className="mt-3">
        {tier.nextTierName ? (
          <>
            <div
              className="h-1.5 overflow-hidden rounded-full bg-[#F1F2F4]"
              role="progressbar"
              aria-label={`Progres ke ${tier.nextTierName}`}
              aria-valuenow={tier.progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full"
                style={{ width: `${tier.progressPercent}%`, backgroundColor: tier.color }}
              />
            </div>
            <p className="mt-2 text-xs text-[#5C6370]">
              {formatPoints(tier.pointsToNext ?? 0)} poin lagi ke {tier.nextTierName}
            </p>
          </>
        ) : (
          <p className="text-xs font-medium text-[#4B515C]">Tier tertinggi</p>
        )}
      </div>
    </section>
  );
};

export default LoyaltyTierCard;
