"use client";

import { useEffect, useState } from "react";
import { fetchAffiliateLinks, trackClick, type AffiliateLink } from "@/lib/affiliate";
import { errorMessage } from "@/lib/errors";
import { money, STATUS_KEYS, STATUS_STEPS } from "@/lib/products";
import { supabase } from "@/lib/supabase";

type Row = {
  id: number;
  quantity: number;
  total_fcfa: number;
  deposit_fcfa: number;
  status: string;
  destination: string;
  created_at: string;
  products: { name: string } | null;
};

const TONES: Record<string, string> = {
  alibaba: "from-gold to-orange",
  "1688": "from-rose to-orange",
  pinduoduo: "from-rose to-gold",
};
const toneOf = (platform: string) => TONES[platform.toLowerCase()] ?? "from-sky to-brand";

export default function Precommandes() {
  const [tab, setTab] = useState<"orders" | "partners">("partners");
  const [rows, setRows] = useState<Row[]>([]);
  const [links, setLinks] = useState<AffiliateLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        if (!supabase) throw new Error("Supabase non configuré");
        const { data, error } = await supabase
          .from("orders")
          .select("id,quantity,total_fcfa,deposit_fcfa,status,destination,created_at,products(name)")
          .order("created_at", { ascending: false });
        if (error) throw error;
        setRows((data ?? []) as unknown as Row[]);
        setLinks(await fetchAffiliateLinks());
      } catch (e) {
        setError(errorMessage(e));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="animate-fade-up flex flex-col gap-5 pb-4">
      <header className="pt-4">
        <h1 className="text-2xl font-extrabold tracking-tight">Mes achats</h1>
        <p className="text-xs text-navy/55">Suis tes précommandes ou découvre des produits partenaires.</p>
      </header>

      <div className="flex rounded-full bg-white p-1 shadow-sm ring-1 ring-line">
        {[
          { key: "orders" as const, label: "Précommandes" },
          { key: "partners" as const, label: "Partenaires" },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex-1 rounded-full py-2.5 text-sm font-bold transition ${tab === t.key ? "bg-brand text-white shadow-md shadow-brand/30" : "text-navy/60"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && <p className="rounded-2xl bg-white p-4 text-sm text-rose shadow-sm">{error}</p>}
      {loading && <p className="text-navy/60">Chargement…</p>}

      {!loading && tab === "orders" && (
        rows.length === 0 ? (
          <p className="rounded-[1.75rem] bg-white p-8 text-center text-navy/60 shadow-sm ring-1 ring-line">Tu n'as encore aucune précommande.</p>
        ) : (
          <ul className="flex flex-col gap-4">
            {rows.map((r) => {
              const step = Math.max(0, STATUS_KEYS.indexOf(r.status));
              return (
                <li key={r.id} className="animate-fade-up rounded-[1.75rem] bg-white p-5 shadow-md ring-1 ring-line">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-extrabold">{r.quantity} × {r.products?.name ?? "Produit"}</p>
                      <p className="text-sm text-navy/60">Livraison · {r.destination}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-brand/10 px-3 py-1 text-xs font-bold text-brand">{STATUS_STEPS[step]}</span>
                  </div>
                  <div className="mt-4 flex gap-1.5">
                    {STATUS_STEPS.map((_, i) => (
                      <span key={i} className={`h-2 flex-1 rounded-full ${i <= step ? "bg-gradient-to-r from-green to-sky" : "bg-line"}`} />
                    ))}
                  </div>
                  <div className="mt-4 flex justify-between text-sm">
                    <span className="text-navy/60">Total {money(r.total_fcfa)}</span>
                    <span className="font-bold text-orange">Acompte {money(r.deposit_fcfa)}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        )
      )}

      {!loading && tab === "partners" && (
        <>
          <p className="rounded-2xl bg-gold/15 p-4 text-xs leading-relaxed text-navy/75">
            Certains liens sont des liens d'affiliation : MARKET peut recevoir une commission si tu achètes via ces liens, sans frais supplémentaire pour toi.
          </p>
          {links.length === 0 ? (
            <p className="rounded-[1.75rem] bg-white p-8 text-center text-navy/60 shadow-sm ring-1 ring-line">Aucun produit partenaire pour le moment.</p>
          ) : (
            <ul className="grid grid-cols-2 gap-4">
              {links.map((l) => (
                <li key={l.id} className="flex flex-col overflow-hidden rounded-[1.75rem] bg-white shadow-md ring-1 ring-line">
                  <div className="relative aspect-square bg-surface">
                    {l.image_url ? (
                      <img src={l.image_url} alt="" loading="lazy" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-sky-gradient text-5xl font-extrabold text-white/90">{l.title.charAt(0).toUpperCase()}</div>
                    )}
                    <span className={`absolute left-3 top-3 rounded-full bg-gradient-to-r px-2.5 py-1 text-[11px] font-extrabold text-white shadow-md ${toneOf(l.platform)}`}>{l.platform}</span>
                  </div>
                  <div className="flex flex-1 flex-col gap-2 p-4">
                    <p className="line-clamp-2 text-sm font-extrabold leading-snug">{l.title}</p>
                    {l.price_label && <p className="text-sm font-bold text-brand">{l.price_label}</p>}
                    <a
                      href={l.url}
                      target="_blank"
                      rel="sponsored noopener noreferrer"
                      onClick={() => trackClick(l.id)}
                      className="mt-auto rounded-2xl bg-gradient-to-r from-brand to-sky py-3 text-center text-sm font-extrabold text-white shadow-md shadow-brand/25 active:scale-95"
                    >
                      Voir sur {l.platform} →
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
