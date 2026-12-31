"use client";

import { useEffect, useMemo, useState } from "react";
import { flag } from "@/lib/countries";
import { errorMessage } from "@/lib/errors";
import { countryName, fetchCatalog, usd, type Product } from "@/lib/products";
import { supabase } from "@/lib/supabase";

const buildMessage = (p: Product, link: string) =>
  `🛒 ${p.name}\n💰 ${usd(p.price_usd)} · 🚚 livraison en ${p.lead_days} jours\n\nCommande sur MARKET : ${link}`;

export default function Publier() {
  const [products, setProducts] = useState<Product[]>([]);
  const [code, setCode] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");
  const [canShare, setCanShare] = useState(false);
  const [selected, setSelected] = useState<Product | null>(null);
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
    setCanShare(typeof navigator !== "undefined" && "share" in navigator);
    (async () => {
      try {
        const list = await fetchCatalog();
        setProducts(list);
        if (supabase) {
          const { data: u } = await supabase.auth.getUser();
          if (u.user) {
            const { data: profile, error: pErr } = await supabase
              .from("profiles")
              .select("referral_code")
              .eq("user_id", u.user.id)
              .maybeSingle();
            if (pErr) throw pErr;
            setCode(profile?.referral_code ?? null);
          }
        }
      } catch (e) {
        setError(errorMessage(e));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const link = code && origin ? `${origin}/inscription?ref=${code}` : "";

  const list = useMemo(
    () => products.filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase())),
    [products, query],
  );

  const flash = (text: string) => {
    setToast(text);
    setTimeout(() => setToast(null), 2000);
  };

  const copy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      flash(label);
    } catch {
      flash("Copie impossible : sélectionne le texte");
    }
  };

  const share = async () => {
    if (!selected) return;
    try {
      await navigator.share({ title: selected.name, text: message });
    } catch {
      /* partage annulé */
    }
  };

  const pick = (p: Product) => {
    setSelected(p);
    setMessage(buildMessage(p, link));
  };

  if (selected) {
    return (
      <>
        <button onClick={() => setSelected(null)} className="mb-4 text-sm font-bold text-brand">
          ← Tous les produits
        </button>

        <div className="overflow-hidden rounded-3xl bg-white shadow-md ring-1 ring-line">
          <div className="relative h-44 bg-sky-gradient">
            {selected.image_url ? (
              <img src={selected.image_url} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-6xl font-extrabold text-white/90">
                {selected.name.charAt(0).toUpperCase()}
              </div>
            )}
            <span className="absolute left-4 top-4 rounded-full bg-white px-3 py-1 text-xs font-bold text-orange">
              {flag(selected.origin)} {countryName.of(selected.origin)}
            </span>
          </div>
          <div className="p-5">
            <p className="text-xl font-extrabold">{selected.name}</p>
            <div className="mt-2 flex items-center justify-between">
              <p className="text-2xl font-extrabold text-brand">{usd(selected.price_usd)}</p>
              <span className="rounded-lg bg-gold/20 px-2.5 py-1 text-xs font-bold text-orange">{selected.lead_days} jours</span>
            </div>
          </div>
        </div>

        <div className="mt-5 rounded-3xl bg-white p-5 shadow-md ring-1 ring-line">
          <p className="text-sm font-bold">Ton lien personnel</p>
          <div className="mt-2 flex items-center gap-2">
            <input readOnly value={link} className="min-w-0 flex-1 rounded-2xl bg-surface px-4 py-3 text-sm outline-none" />
            <button onClick={() => copy(link, "Lien copié")} className="shrink-0 rounded-2xl bg-navy px-4 py-3 text-sm font-bold text-white">
              Copier
            </button>
          </div>

          <p className="mt-5 text-sm font-bold">Message à publier</p>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={6}
            className="mt-2 w-full rounded-2xl border border-line bg-white p-4 text-sm outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
          />

          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              onClick={() => copy(message, "Message copié")}
              className="rounded-2xl bg-brand py-3.5 font-extrabold text-white shadow-md shadow-brand/30 active:scale-[0.98]"
            >
              Copier le message
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(message)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-2xl bg-green py-3.5 text-center font-extrabold text-navy active:scale-[0.98]"
            >
              WhatsApp
            </a>
          </div>
          {canShare && (
            <button onClick={share} className="mt-3 w-full rounded-2xl border-2 border-brand/20 py-3.5 font-bold text-brand">
              Partager
            </button>
          )}
        </div>

        {toast && <Toast text={toast} />}
      </>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-extrabold">Publier</h1>
      <p className="mb-5 mt-1 text-sm text-navy/60">Choisis un produit, puis partage-le avec ton lien personnel.</p>

      <div className="mb-5 rounded-3xl bg-sky-gradient p-5 text-white shadow-lg">
        <p className="text-sm text-white/80">Ton code de parrainage</p>
        <p className="mt-1 text-3xl font-extrabold tracking-[0.2em]">{code ?? (loading ? "…" : "—")}</p>
        {!code && !loading && <p className="mt-2 text-xs text-white/80">Ton code apparaîtra ici une fois ton profil chargé.</p>}
      </div>

      {error && <p className="mb-4 rounded-2xl bg-white p-4 text-sm text-rose shadow-sm">{error}</p>}

      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Rechercher un produit"
        className="mb-4 w-full rounded-2xl border border-line bg-white px-4 py-3.5 shadow-sm outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
      />

      {loading ? (
        <p className="text-navy/60">Chargement…</p>
      ) : list.length === 0 ? (
        <p className="rounded-2xl bg-white p-6 text-center text-navy/60 shadow-sm">Aucun produit à publier pour le moment.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {list.map((p) => (
            <li key={p.id} className="flex items-center gap-4 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-line">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-sky-gradient text-xl font-extrabold text-white">
                {p.image_url ? <img src={p.image_url} alt="" className="h-full w-full object-cover" /> : p.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{p.name}</p>
                <p className="text-sm font-extrabold text-brand">{usd(p.price_usd)}</p>
              </div>
              <button
                onClick={() => pick(p)}
                disabled={!link}
                className="shrink-0 rounded-xl bg-green px-4 py-2.5 text-sm font-extrabold text-navy disabled:opacity-40"
              >
                Publier
              </button>
            </li>
          ))}
        </ul>
      )}

      {toast && <Toast text={toast} />}
    </>
  );
}

function Toast({ text }: { text: string }) {
  return (
    <div className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-navy px-5 py-2.5 text-sm font-semibold text-white shadow-lg">
      {text}
    </div>
  );
}
