import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useLoginDialog } from "@/contexts/LoginDialogContext";

interface ReviewRow {
  id: string;
  rating: number;
  review_text: string | null;
  reviewer_name: string | null;
  created_at: string;
}

const Stars = ({ value, onPick }: { value: number; onPick?: (v: number) => void }) => (
  <div className="flex gap-1" role={onPick ? "radiogroup" : undefined} aria-label={onPick ? "Berikan rating" : undefined}>
    {[1, 2, 3, 4, 5].map((n) => {
      const filled = n <= value;
      const cls = `h-6 w-6 ${filled ? "fill-[#B8892B] text-[#B8892B]" : "text-[#C9CDD3]"}`;
      return onPick ? (
        <button key={n} type="button" role="radio" aria-checked={filled} aria-label={`${n} bintang`}
          onClick={() => onPick(n)} className="p-0.5">
          <Star className={cls} />
        </button>
      ) : (
        <Star key={n} className={cls} aria-hidden />
      );
    })}
  </div>
);

const dateLabel = (iso: string) =>
  new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));

const CatalogReviews = ({ serviceId, serviceName }: { serviceId: string; serviceName: string }) => {
  const { user } = useAuth();
  const { openLoginDialog } = useLoginDialog();
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);

  const reviewsQuery = useQuery({
    queryKey: ["catalog-reviews", serviceId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("catalog_reviews" as never)
        .select("id, rating, review_text, reviewer_name, created_at")
        .eq("service_id", serviceId)
        .eq("is_published", true)
        .order("created_at", { ascending: false })
        .limit(50)
        .abortSignal(AbortSignal.timeout(10000));
      if (error) throw error;
      return (data ?? []) as unknown as ReviewRow[];
    },
  });

  const bookingsQuery = useQuery({
    queryKey: ["catalog-review-bookings", user?.id, serviceId],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from("bookings")
        .select("id, service_status, status, created_at")
        .eq("user_id", user.id)
        .contains("service_ids", [serviceId])
        .eq("service_status", "completed")
        .order("created_at", { ascending: false })
        .limit(20)
        .abortSignal(AbortSignal.timeout(10000));
      if (error) throw error;
      return data ?? [];
    },
  });

  const myReviewsQuery = useQuery({
    queryKey: ["catalog-review-mine", user?.id, serviceId],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from("catalog_reviews" as never)
        .select("booking_id")
        .eq("user_id", user.id)
        .eq("service_id", serviceId)
        .abortSignal(AbortSignal.timeout(10000));
      if (error) throw error;
      return (data ?? []) as { booking_id: string }[];
    },
  });

  const reviews = reviewsQuery.data ?? [];
  const reviewedBookingIds = new Set((myReviewsQuery.data ?? []).map((r) => r.booking_id));
  const reviewable = (bookingsQuery.data ?? []).find((b) => !reviewedBookingIds.has(b.id));
  const avg = reviews.length ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : 0;

  const submit = async () => {
    if (!reviewable || rating === 0) return;
    setSaving(true);
    const { data, error } = await supabase.rpc("submit_catalog_review" as never, {
      _service_id: serviceId,
      _booking_id: reviewable.id,
      _rating: rating,
      _review_text: text,
    } as never);
    setSaving(false);
    const result = data as { ok?: boolean; error?: string } | null;
    if (error || !result?.ok) {
      toast.error(
        result?.error === "already_submitted"
          ? "Booking ini sudah pernah diberi ulasan."
          : "Ulasan belum bisa disimpan. Coba lagi.",
      );
      return;
    }
    toast.success("Terima kasih atas ulasannya!");
    setRating(0);
    setText("");
    queryClient.invalidateQueries({ queryKey: ["catalog-reviews", serviceId] });
    queryClient.invalidateQueries({ queryKey: ["catalog-review-bookings", user?.id, serviceId] });
  };

  return (
    <section className="rounded-[18px] border border-border/60 bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[0.9375rem] font-bold text-foreground">Ulasan pelanggan</h2>
        {reviews.length > 0 && (
          <span className="inline-flex items-center gap-1.5 text-[0.875rem] font-semibold text-foreground">
            <Star className="h-4 w-4 fill-[#B8892B] text-[#B8892B]" />
            {avg.toFixed(1)}
            <span className="font-normal text-muted-foreground">({reviews.length})</span>
          </span>
        )}
      </div>

      {reviews.length === 0 && !reviewable && (
        <p className="mt-2 text-[0.875rem] text-muted-foreground">Belum ada ulasan untuk {serviceName}.</p>
      )}

      <ul className="mt-3 space-y-3">
        {reviews.map((r) => (
          <li key={r.id} className="border-t border-border pt-3 first:border-t-0 first:pt-0">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[0.875rem] font-semibold text-foreground">{r.reviewer_name}</p>
              <span className="text-[12px] text-muted-foreground">{dateLabel(r.created_at)}</span>
            </div>
            <div className="mt-1">
              <Stars value={r.rating} />
            </div>
            {r.review_text && (
              <p className="mt-1 whitespace-pre-line text-[0.875rem] leading-relaxed text-muted-foreground">{r.review_text}</p>
            )}
          </li>
        ))}
      </ul>

      <div className="mt-4 border-t border-border pt-4">
        {!user ? (
          <button
            type="button"
            onClick={() => openLoginDialog(window.location.pathname)}
            className="flex min-h-[3.125rem] w-full items-center justify-center rounded-full bg-[#D60000] px-4 text-[0.9375rem] font-bold text-white active:bg-[#B80000]"
          >
            Masuk untuk memberi ulasan
          </button>
        ) : reviewable ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
            className="space-y-3"
          >
            <p className="text-[0.875rem] font-semibold text-foreground">
              Pernah booking {serviceName}? Ceritakan pengalamanmu.
            </p>
            <Stars value={rating} onPick={setRating} />
            <label className="block">
              <span className="sr-only">Tulis ulasan</span>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={3}
                maxLength={1000}
                placeholder="Tulis ulasan jujurmu…"
                className="w-full rounded-[14px] border border-[#DADDE2] bg-white px-3 py-2.5 text-[0.875rem] text-foreground outline-none focus:border-[#D60000]"
              />
            </label>
            <button
              type="submit"
              disabled={rating === 0 || saving}
              className="flex min-h-[3.125rem] w-full items-center justify-center rounded-full bg-[#D60000] px-4 text-[0.9375rem] font-bold text-white disabled:opacity-50 active:bg-[#B80000]"
            >
              {saving ? "Menyimpan…" : "Kirim ulasan"}
            </button>
          </form>
        ) : (
          <p className="text-[0.875rem] text-muted-foreground">
            Ulasan hanya untuk pelanggan yang booking {serviceName} sudah selesai.
          </p>
        )}
      </div>
    </section>
  );
};

export default CatalogReviews;
