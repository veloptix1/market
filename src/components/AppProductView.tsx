"use client";

import { useEffect, useState } from "react";
import OrderSheet from "@/components/OrderSheet";
import { useAppName } from "@/lib/app-settings";
import { flag } from "@/lib/countries";
import { errorMessage } from "@/lib/errors";
import { countryName, discountPct, fetchCategories, fetchProduct, finalPrice, KIND_LABEL, money, photosOf, type Product } from "@/lib/products";
import { supabase } from "@/lib/supabase";

// Retour dans l'historique de l'application (et non vers la sortie)
export function goBack(fallback = "/dashboard") {
  if (window.history.length > 1) window.history.back();
  else window.location.href = fallback;
}

export default function AppProductView() {
  const appName = useAppName();
  const [product, setProduct] = useState<Product | null>(null);
  const [categoryName, setCategoryName] = useState<string | null>(null);
  const [referral, setReferral] = useState<string | null>(null);
  const [isOwner, setIsOwner] = useState(false);
  const [index, setIndex] = useState(0);
  const [ordering, setOrdering] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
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

  const share = async () => {
    if (!product || !referral) return;
    const text = `🛒 ${product.name}\n💰 ${money(finalPrice(product))}\n\nCommande sur ${appName} : ${window.location.origin}/inscription?ref=${referral}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: product.name, text });
        return;
      } catch {
        return;
      }
    }
    await navigator.clipboard.writeText(text);
    setToast("Message copié");
    setTimeout(() => setToast(null), 2000);
  };

  if (loading) return <div className="min-h-dvh rounded-3xl shimmer" />;
  if (error || !product) {
    return (
      <div className="pt-6">
        <p className="rounded-3xl bg-white p-6 text-center font-bold text-rose shadow-sm">{error ?? "Produit introuvable"}</p>
        <button onClick={() => goBack()} className="mt-4 w-full rounded-2xl bg-white py-4 font-bold text-brand shadow-sm">Retour</button>
      </div>
    );
  }

  const photos = photosOf(product);
  const pct = discountPct(product);
  const physical = product.kind === "physique" || product.kind === "service";
  const zones = product.delivery ?? [];
  const specs = product.specs ?? [];

  return (
    <div className="-mx-4 min-h-dvh bg-surface pb-44">
      <div className="fixed inset-x-0 top-0 z-40 flex items-center justify-between px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
        <button onClick={() => goBack()} aria-label="Retour" className="flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-navy shadow-lg backdrop-blur">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="m15 6-6 6 6 6" /></svg>
        </button>
        <button onClick={share} disabled={!referral} aria-label="Partager" className="flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-brand shadow-lg backdrop-blur disabled:opacity-40">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="18" cy="5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="19" r="2.5" /><path d="m8.2 10.8 7.6-4.6M8.2 13.2l7.6 4.6" /></svg>
        </button>
      </div>

      <div className="relative">
        <div
          className="flex snap-x snap-mandatory overflow-x-auto bg-navy [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        >
          {photos.length ? (
            photos.map((src, i) => <img key={i} src={src} alt="" className="aspect-[4/5] w-full shrink-0 snap-center object-cover" />)
          ) : (
            <div className="flex aspect-[4/5] w-full items-center justify-center bg-sky-gradient text-8xl font-extrabold text-white/90">{product.name.charAt(0)}</div>
          )}
        </div>
        {photos.length > 1 && (
          <span className="absolute bottom-10 right-4 rounded-full bg-navy/70 px-3 py-1 text-xs font-bold text-white backdrop-blur">
            {index + 1} / {photos.length}
          </span>
        )}
        {pct > 0 && <span className="absolute left-4 top-24 rounded-full bg-rose px-3 py-1.5 text-xs font-extrabold text-white shadow-lg shadow-rose/40">-{pct}%</span>}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-surface to-transparent" />
      </div>

      <div className="relative -mt-6 flex flex-col gap-4 rounded-t-[2rem] bg-surface px-5 pt-6">
        <div className="flex flex-wrap gap-2">
          <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-bold text-brand">{KIND_LABEL[product.kind]}</span>
          {categoryName && <span className="rounded-full bg-orange/15 px-3 py-1 text-xs font-bold text-orange">{categoryName}</span>}
          <span className="rounded-full bg-white px-3 py-1 text-xs font-bold ring-1 ring-line">{flag(product.origin)} {countryName.of(product.origin)}</span>
        </div>
        <h1 className="text-2xl font-extrabold leading-tight">{product.name}</h1>
        <div className="flex flex-wrap items-end gap-3">
          <span className="text-3xl font-extrabold text-brand">{money(finalPrice(product))}</span>
          {pct > 0 && <span className="pb-1 text-base text-navy/40 line-through">{money(product.price_fcfa)}</span>}
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-sky/15 p-3"><p className="text-[11px] text-navy/55">Délai</p><p className="mt-1 font-extrabold">{physical ? `${product.lead_days} j` : "Immédiat"}</p></div>
          <div className="rounded-2xl bg-gold/20 p-3"><p className="text-[11px] text-navy/55">Dispo</p><p className="mt-1 font-extrabold">{product.stock ?? "—"}</p></div>
          <div className="rounded-2xl bg-rose/10 p-3"><p className="text-[11px] text-navy/55">Acompte</p><p className="mt-1 font-extrabold">30 %</p></div>
        </div>

        {zones.length > 0 && (
          <section className="rounded-[1.75rem] bg-white p-5 shadow-sm ring-1 ring-line">
            <h2 className="font-extrabold">{physical ? "Livraison" : "Accès"}</h2>
            <ul className="mt-3 flex flex-col gap-3">
              {zones.map((z, i) => (
                <li key={i} className="rounded-2xl border-l-4 border-brand bg-surface p-4">
                  <p className="font-bold">{flag(z.country)} {countryName.of(z.country)}{z.city ? ` · ${z.city}` : ""}</p>
                  <p className="mt-1 text-sm text-navy/70">{z.details}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {product.description && (
          <section className="rounded-[1.75rem] bg-white p-5 shadow-sm ring-1 ring-line">
            <h2 className="font-extrabold">Description</h2>
            <p className="mt-2 whitespace-pre-line leading-relaxed text-navy/75">{product.description}</p>
          </section>
        )}

        {specs.length > 0 && (
          <section className="rounded-[1.75rem] bg-white p-5 shadow-sm ring-1 ring-line">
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

      <div className="fixed inset-x-3 bottom-3 z-40 flex items-center gap-2 rounded-[1.75rem] bg-white p-2 pl-5 shadow-2xl shadow-navy/20 ring-1 ring-line" style={{ paddingBottom: "calc(0.5rem + env(safe-area-inset-bottom))" }}>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] text-navy/50">Prix</p>
          <p className="truncate font-extrabold text-brand">{money(finalPrice(product))}</p>
        </div>
        {isOwner && (
          <a href={`/dashboard/produit/modifier?id=${product.id}`} className="rounded-2xl bg-navy px-4 py-3.5 text-sm font-extrabold text-white">Modifier</a>
        )}
        <button onClick={() => setOrdering(true)} className="rounded-2xl bg-gradient-to-r from-green to-sky px-6 py-3.5 font-extrabold text-navy shadow-lg shadow-green/30 active:scale-95">
          {product.kind === "physique" ? "Précommander" : "Acheter"}
        </button>
      </div>

      {ordering && <OrderSheet product={product} onClose={() => setOrdering(false)} />}
      {toast && <div className="fixed bottom-28 left-1/2 z-50 -translate-x-1/2 rounded-full bg-navy px-5 py-2.5 text-sm font-semibold text-white shadow-lg">{toast}</div>}
    </div>
  );
}
