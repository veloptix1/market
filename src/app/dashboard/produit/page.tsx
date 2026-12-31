"use client";

import { useEffect, useState } from "react";
import AppProductView from "@/components/AppProductView";
import OrderSheet from "@/components/OrderSheet";
import { usePlatform } from "@/lib/platform";
import { useAppName } from "@/lib/app-settings";
import { flag } from "@/lib/countries";
import { errorMessage } from "@/lib/errors";
import {
  countryName,
  discountPct,
  fetchCategories,
  fetchProduct,
  finalPrice,
  KIND_LABEL,
  money,
  photosOf,
  type Product,
} from "@/lib/products";
import { supabase } from "@/lib/supabase";

export default function ProduitPage() {
  const appName = useAppName();
  const platform = usePlatform();
  const [product, setProduct] = useState<Product | null>(null);
  const [categoryName, setCategoryName] = useState<string | null>(null);
  const [referral, setReferral] = useState<string | null>(null);
  const [isOwner, setIsOwner] = useState(false);
  const [origin, setOrigin] = useState("");
  const [index, setIndex] = useState(0);
  const [ordering, setOrdering] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
    const id = Number(new URLSearchParams(window.location.search).get("id"));
    if (!id) {
      setError("Produit introuvable");
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const p = await fetchProduct(id);
        if (!p) throw new Error("Ce produit n'est plus disponible");
        setProduct(p);
        const cats = await fetchCategories();
        setCategoryName(cats.find((c) => c.id === p.category_id)?.name ?? null);
        if (supabase) {
          const { data: u } = await supabase.auth.getUser();
          if (u.user) {
            setIsOwner(u.user.id === p.owner_id);
            const { data: profile } = await supabase.from("profiles").select("referral_code").eq("user_id", u.user.id).maybeSingle();
            setReferral(profile?.referral_code ?? null);
          }
        }
      } catch (e) {
        setError(errorMessage(e));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const flash = (text: string) => {
    setToast(text);
    setTimeout(() => setToast(null), 2000);
  };

  const share = async () => {
    if (!product || !referral) return;
    const link = `${origin}/inscription?ref=${referral}`;
    const text = `🛒 ${product.name}\n💰 ${money(finalPrice(product))}\n\nCommande sur ${appName} : ${link}`;
    try {
      await navigator.clipboard.writeText(text);
      flash("Message copié");
    } catch {
      flash("Copie impossible");
    }
  };

  if (platform === "native") return <AppProductView />;
  if (loading) return <p className="p-6 text-navy/60">Chargement…</p>;
  if (error || !product) {
    return (
      <div className="m-4 rounded-[2rem] bg-white p-8 text-center shadow-md ring-1 ring-line">
        <p className="font-bold text-rose">{error ?? "Produit introuvable"}</p>
        <a href="/dashboard" className="mt-4 inline-block font-bold text-brand">← Retour au catalogue</a>
      </div>
    );
  }

  const photos = photosOf(product);
  const pct = discountPct(product);
  const specs = product.specs ?? [];
  const zones = product.delivery ?? [];
  const physical = product.kind === "physique" || product.kind === "service";

  return (
    <div className="animate-fade-up -mx-4 pb-40">
      <div className="relative">
        <div
          className="flex snap-x snap-mandatory overflow-x-auto bg-navy"
          onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        >
          {photos.length ? (
            photos.map((src, i) => <img key={i} src={src} alt="" className="aspect-[4/5] w-full shrink-0 snap-center object-cover" />)
          ) : (
            <div className="flex aspect-[4/5] w-full items-center justify-center bg-sky-gradient text-8xl font-extrabold text-white/90">
              {product.name.charAt(0).toUpperCase()}
            </div>
          )}
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-surface to-transparent" />

        <div className="absolute inset-x-4 top-4 flex items-center justify-between">
          <a href="/dashboard" aria-label="Retour" className="flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-navy shadow-lg backdrop-blur">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="m15 6-6 6 6 6" /></svg>
          </a>
          <button onClick={share} disabled={!referral} aria-label="Partager" className="flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-brand shadow-lg backdrop-blur disabled:opacity-40">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="18" cy="5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="19" r="2.5" /><path d="m8.2 10.8 7.6-4.6M8.2 13.2l7.6 4.6" /></svg>
          </button>
        </div>

        {pct > 0 && (
          <span className="absolute left-4 top-20 rounded-full bg-rose px-3 py-1.5 text-xs font-extrabold text-white shadow-lg shadow-rose/40">-{pct}%</span>
        )}

        {photos.length > 1 && (
          <div className="absolute inset-x-0 bottom-14 flex justify-center gap-1.5">
            {photos.map((_, i) => (
              <span key={i} className={`h-1.5 rounded-full transition-all ${i === index ? "w-6 bg-white" : "w-1.5 bg-white/50"}`} />
            ))}
          </div>
        )}
      </div>

      <div className="relative z-10 -mt-14 flex flex-col gap-4 px-4">
        <section className="rounded-[2rem] bg-white p-5 shadow-xl shadow-navy/10 ring-1 ring-line">
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-bold text-brand">{KIND_LABEL[product.kind]}</span>
            {categoryName && <span className="rounded-full bg-orange/15 px-3 py-1 text-xs font-bold text-orange">{categoryName}</span>}
            <span className="rounded-full bg-surface px-3 py-1 text-xs font-bold">{flag(product.origin)} {countryName.of(product.origin)}</span>
          </div>
          <h1 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight">{product.name}</h1>

          <div className="mt-4 flex flex-wrap items-end gap-3">
            <span className="text-3xl font-extrabold text-brand">{money(finalPrice(product))}</span>
            {pct > 0 && <span className="pb-1 text-base text-navy/40 line-through">{money(product.price_fcfa)}</span>}
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-2xl bg-sky/15 p-3">
              <p className="text-[11px] font-semibold text-navy/55">Délai</p>
              <p className="mt-1 font-extrabold">{physical ? `${product.lead_days} j` : "Immédiat"}</p>
            </div>
            <div className="rounded-2xl bg-gold/20 p-3">
              <p className="text-[11px] font-semibold text-navy/55">Disponible</p>
              <p className="mt-1 font-extrabold">{product.stock ?? "—"}</p>
            </div>
            <div className="rounded-2xl bg-rose/10 p-3">
              <p className="text-[11px] font-semibold text-navy/55">Acompte</p>
              <p className="mt-1 font-extrabold">30 %</p>
            </div>
          </div>

          {isOwner && (
            <a href={`/dashboard/produit/modifier?id=${product.id}`} className="mt-5 flex items-center justify-center gap-2 rounded-2xl bg-navy py-3.5 font-extrabold text-white shadow-lg shadow-navy/20 active:scale-[0.98]">
              ✎ Modifier mon produit
            </a>
          )}
        </section>

        {zones.length > 0 && (
          <section className="rounded-[2rem] bg-white p-5 shadow-md ring-1 ring-line">
            <h2 className="font-extrabold">{physical ? "Livraison" : "Accès"}</h2>
            <ul className="mt-3 flex flex-col gap-3">
              {zones.map((z, i) => (
                <li key={i} className="rounded-2xl border-l-4 border-brand bg-surface p-4">
                  <p className="font-bold">{flag(z.country)} {countryName.of(z.country)}{z.city ? ` · ${z.city}` : ""}</p>
                  <p className="mt-1 text-sm leading-relaxed text-navy/70">{z.details}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {product.description && (
          <section className="rounded-[2rem] bg-white p-5 shadow-md ring-1 ring-line">
            <h2 className="font-extrabold">Description</h2>
            <p className="mt-2 whitespace-pre-line leading-relaxed text-navy/75">{product.description}</p>
          </section>
        )}

        {specs.length > 0 && (
          <section className="rounded-[2rem] bg-white p-5 shadow-md ring-1 ring-line">
            <h2 className="font-extrabold">Caractéristiques</h2>
            <dl className="mt-3 divide-y divide-line">
              {specs.map((s, i) => (
                <div key={i} className="flex justify-between gap-4 py-3 text-sm">
                  <dt className="text-navy/60">{s.label}</dt>
                  <dd className="text-right font-semibold">{s.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-24 z-30 mx-auto flex w-[calc(100%-2rem)] max-w-sm items-center gap-3 rounded-full bg-white p-2 pl-5 shadow-2xl shadow-navy/20 ring-1 ring-line">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold text-navy/50">Prix</p>
          <p className="truncate font-extrabold text-brand">{money(finalPrice(product))}</p>
        </div>
        <button onClick={() => setOrdering(true)} className="rounded-full bg-gradient-to-r from-green to-sky px-6 py-3.5 font-extrabold text-navy shadow-lg shadow-green/30 transition active:scale-95">
          {product.kind === "physique" ? "Précommander" : "Acheter"}
        </button>
      </div>

      {ordering && <OrderSheet product={product} onClose={() => setOrdering(false)} />}

      {toast && (
        <div className="fixed bottom-44 left-1/2 z-50 -translate-x-1/2 rounded-full bg-navy px-5 py-2.5 text-sm font-semibold text-white shadow-lg">{toast}</div>
      )}
    </div>
  );
}
