import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X, Wrench, CircleDot } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type Hit = { id: string; kind: "jasa" | "ban"; title: string; sub: string; category?: string };

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const digits = (s: string) => s.replace(/\D/g, "");

/** Cocok lintas format, mirip pencarian Pricelist ("185/65r14" = "1856514", "ganti oli"). */
const matches = (text: string, q: string) => {
  const t = norm(text);
  const td = digits(text);
  return q
    .toLowerCase()
    .replace(/(\d)([a-z])/gi, "$1 $2")
    .split(/[\s/\-.]+/)
    .filter(Boolean)
    .every((tok) => {
      const n = norm(tok);
      if (!n) return true;
      if (/^\d+$/.test(n)) return td.includes(n) || t.includes(n);
      return t.includes(n);
    }) || (digits(q).length >= 4 && td.includes(digits(q)));
};

let cache: Hit[] | null = null;

const HomeCatalogSearch = () => {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Hit[]>(cache ?? []);
  const [loading, setLoading] = useState(false);
  const loaded = useRef(!!cache);

  const load = async () => {
    if (loaded.current) return;
    loaded.current = true;
    setLoading(true);
    const [s, t] = await Promise.all([
      supabase.from("services").select("id,name,category,description").eq("is_active", true).limit(300),
      supabase.from("tires").select("id,brand,type,size").eq("is_active", true).limit(800),
    ]);
    const list: Hit[] = [
      ...((s.data ?? []) as any[]).map((r) => ({ id: r.id, kind: "jasa" as const, title: r.name, sub: String(r.category ?? "Jasa").replace(/-/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase()), category: r.category })),
      ...((t.data ?? []) as any[]).map((r) => ({ id: r.id, kind: "ban" as const, title: `${r.brand ?? ""} ${r.type ?? ""}`.trim(), sub: r.size ?? "Ban" })),
    ];
    cache = list;
    setItems(list);
    setLoading(false);
  };

  useEffect(() => { if (q) void load(); }, [q]);

  const hits = useMemo(() => {
    const query = q.trim();
    if (!query) return [];
    return items.filter((h) => matches(`${h.title} ${h.sub}`, query)).slice(0, 8);
  }, [items, q]);

  const open = (h: Hit) => {
    const params = new URLSearchParams({ q: q.trim() });
    if (h.kind === "ban") params.set("category", "tires");
    else if (h.category) params.set("category", h.category);
    navigate(`/katalog?${params.toString()}`);
  };

  return (
    <div className="relative z-50" data-search-open={q.trim() ? "true" : "false"}>
      <label className="home-catalog-search relative z-50 home-solid flex h-[40px] items-center gap-2 rounded-full border-0 bg-card px-3.5 shadow-none">
        <Search className="h-[16px] w-[16px] shrink-0 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => void load()}
          placeholder="Cari ban, oli, servis…"
          aria-label="Cari ban, oli, atau servis"
          className="min-w-0 flex-1 bg-transparent text-[1rem] scale-[0.8125] origin-left w-[123%] text-foreground placeholder:text-muted-foreground border-0 outline-none ring-0 focus:!shadow-none focus-visible:!outline-none focus-visible:!shadow-none"
          enterKeyHint="search"
        />
        {q && (
          <button type="button" onClick={() => setQ("")} aria-label="Hapus pencarian" className="-mr-2 flex h-[40px] w-[40px] items-center justify-center text-muted-foreground">
            <X className="h-4 w-4" />
          </button>
        )}
      </label>

      {q.trim() && (
        <div aria-hidden onClick={() => setQ("")} className="fixed inset-0 z-40 bg-foreground/20" />
      )}
      {q.trim() && (
        <div className="absolute inset-x-0 top-[calc(100%+6px)] z-50 max-h-[55dvh] overflow-y-auto rounded-2xl border border-border bg-card p-1 shadow-xl">
          {loading ? (
            <p className="px-3 py-3 text-[13px] text-muted-foreground">Mencari…</p>
          ) : hits.length === 0 ? (
            <p className="px-3 py-3 text-[13px] text-muted-foreground">Tidak ada hasil untuk “{q}”.</p>
          ) : (
            hits.map((h) => (
              <button key={`${h.kind}-${h.id}`} type="button" onClick={() => open(h)} className="flex min-h-[48px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-muted">
                {h.kind === "ban" ? <CircleDot className="h-4 w-4 shrink-0 text-primary" /> : <Wrench className="h-4 w-4 shrink-0 text-primary" />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold text-foreground">{h.title}</span>
                  <span className="block truncate text-[11px] text-muted-foreground">{h.kind === "ban" ? "Ban" : "Jasa"} · {h.sub}</span>
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default HomeCatalogSearch;
