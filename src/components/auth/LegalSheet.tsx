import { useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Drawer, DrawerContent, DrawerTitle, DrawerDescription } from "@/components/ui/drawer";

export type LegalSheetSlug = "terms" | "privacy";

const LABEL: Record<LegalSheetSlug, string> = {
  terms: "Syarat & Ketentuan",
  privacy: "Kebijakan Privasi",
};

// Simpan isi dokumen yang sudah dimuat supaya buka-tutup berikutnya langsung tampil.
const cache: Partial<Record<LegalSheetSlug, { title: string; content: string; updated_at: string } | null>> = {};

interface Props {
  slug: LegalSheetSlug | null;
  onClose: () => void;
  /** Dipanggil saat user menekan "Saya setuju". */
  onAgree: () => void;
}

/** Pop up (bottom sheet) Syarat & Ketentuan / Kebijakan Privasi di halaman Masuk. */
export default function LegalSheet({ slug, onClose, onAgree }: Props) {
  const [doc, setDoc] = useState<{ title: string; content: string; updated_at: string } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!slug) return;
    if (slug in cache) {
      setDoc(cache[slug] ?? null);
      return;
    }
    setLoading(true);
    setDoc(null);
    (supabase as any)
      .rpc("get_legal_document", { _slug: slug })
      .maybeSingle()
      .then(({ data }: any) => {
        cache[slug] = data ?? null;
        setDoc(data ?? null);
        setLoading(false);
      }, () => setLoading(false));
  }, [slug]);

  const title = slug ? doc?.title || LABEL[slug] : "";

  return (
    <Drawer open={!!slug} onOpenChange={(open) => !open && onClose()} shouldScaleBackground={false}>
      <DrawerContent className="max-h-[85dvh] rounded-t-[1.75rem] border-0 bg-white font-sans text-[#1A1D23]">
        <div className="flex items-start justify-between gap-3 px-5 pb-3 pt-4">
          <div className="min-w-0">
            <DrawerTitle className="text-[1.125rem] font-bold leading-tight">{title}</DrawerTitle>
            <DrawerDescription className="mt-1 text-[12px] text-[#6B7280]">
              {doc?.updated_at
                ? `Terakhir diperbarui ${new Date(doc.updated_at).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}`
                : "Stroban Service"}
            </DrawerDescription>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F1F2F4] text-[#4B515C] -mr-1 -mt-1"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-[8rem] flex-1 overflow-y-auto overscroll-contain px-5 pb-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-[#8A9099]" />
            </div>
          ) : (
            <div className="whitespace-pre-wrap text-[13px] leading-[1.6] text-[#4B515C]">
              {doc?.content || "Isi dokumen belum tersedia. Silakan coba lagi nanti."}
            </div>
          )}
        </div>

        <div className="border-t border-[#E5E7EB] px-5 pt-3" style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom, 0px))" }}>
          <button
            type="button"
            onClick={() => { onAgree(); onClose(); }}
            className="h-[3.125rem] w-full rounded-full bg-[#D60000] text-[1rem] font-bold text-white transition-colors hover:bg-[#B80000]"
          >
            Saya setuju
          </button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
