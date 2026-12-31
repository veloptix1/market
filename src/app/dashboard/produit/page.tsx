"use client";

import { useEffect, useState } from "react";
import OrderSheet from "@/components/OrderSheet";
import { flag } from "@/lib/countries";
import { errorMessage } from "@/lib/errors";
import {
  KIND_LABEL,
  countryName,
  discountPct,
  fetchCategories,
  fetchProduct,
  finalPrice,
  photosOf,
  money,
  type Product,
} from "@/lib/products";
import { supabase } from "@/lib/supabase";

export default function ProduitPage() {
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
            const { data: profile } = await supabase
              .from("profiles")
              .select("referral_code")
              .eq("user_id", u.user.id)
              .maybeSingle();
            setReferral(profile?.referral_code ?? null);
            setIsOwner(u.user.id === p.owner_id);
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
    const text = `🛒 ${product.name}\n💰 ${money(finalPrice(product))}\n\nCommande sur MARKET : ${link}`;
    try {
      await navigator.clipboard.writeText(text);
      flash("Message copié");
    } catch {
      flash("Copie impossible");
    }
  };

  if (loading) return <p className="text-navy/60">Chargement…</p>;
  if (error || !product) {
    return (
      <div className="rounded-3xl bg-white p-8 text-center shadow-md ring-1 ring-line">
        <p className="font-bold text-rose">{error ?? "Produit introuvable"}</p>
        <a href="/dashboard" className="mt-4 inline-block font-bold text-brand">← Retour au catalogue</a>
      </div>
    );
  }

  const photos = photosOf(product);
  const pct = discountPct(product);
  const specs = product.specs ?? [];

  return (
    <>
      <a href="/dashboard" className="mb-4 inline-block text-sm font-bold text-brand">← Catalogue</a>

      <section className="overflow-hidden rounded-3xl bg-white shadow-md ring-1 ring-line">
        <div
          className="flex snap-x snap-mandatory overflow-x-auto bg-sky-gradient"
          onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        >
          {photos.length ? (
            photos.map((src, i) => (
              <img key={i} src={src} alt="" className="aspect-square w-full shrink-0 snap-center object-cover" />
            ))
          ) : (
            <div className="flex aspect-square w-full items-center justify-center text-7xl font-extrabold text-white/90">
              {product.name.charAt(0).toUpperCase()}
            </div>
          )}
        </div>
        {photos.length > 1 && (
          <div className="flex justify-center gap-1.5 py-3">
            {photos.map((_, i) => (
              <span key={i} className={`h-1.5 rounded-full transition-all ${i === index ? "w-6 bg-brand" : "w-1.5 bg-line"}`} />
            ))}
          </div>
        )}
      </section>

      <section className="mt-5 rounded-3xl bg-white p-5 shadow-md ring-1 ring-line">
        <div className="flex flex-wrap gap-2">
          <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-bold text-brand">{KIND_LABEL[product.kind]}</span>
          {categoryName && <span className="rounded-full bg-orange/15 px-3 py-1 text-xs font-bold text-orange">{categoryName}</span>}
          <span className="rounded-full bg-surface px-3 py-1 text-xs font-bold">{flag(product.origin)} {countryName.of(product.origin)}</span>
        </div>
        <h1 className="mt-3 text-2xl font-extrabold leading-tight">{product.name}</h1>

        <div className="mt-4 flex flex-wrap items-end gap-3">
          <span className="text-3xl font-extrabold text-brand">{money(finalPrice(product))}</span>
          {pct > 0 && (
            <>
              <span className="text-base text-navy/40 line-through">{money(product.price_fcfa)}</span>
              <span className="rounded-full bg-rose px-2.5 py-1 text-xs font-extrabold text-white">-{pct}%</span>
            </>
          )}
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-surface p-3">
            <p className="text-xs text-navy/50">Délai</p>
            <p className="mt-1 font-extrabold">{product.kind === "physique" || product.kind === "service" ? `${product.lead_days} j` : "Immédiat"}</p>
          </div>
          <div className="rounded-2xl bg-surface p-3">
            <p className="text-xs text-navy/50">Disponible</p>
            <p className="mt-1 font-extrabold">{product.stock ?? "—"}</p>
          </div>
          <div className="rounded-2xl bg-surface p-3">
            <p className="text-xs text-navy/50">Acompte</p>
            <p className="mt-1 font-extrabold">30 %</p>
          </div>
        </div>
      </section>

      {(product.delivery ?? []).length > 0 && (
        <section className="mt-5 rounded-3xl bg-white p-5 shadow-md ring-1 ring-line">
          <h2 className="font-extrabold">{product.kind === "physique" || product.kind === "service" ? "Livraison" : "Accès"}</h2>
          <ul className="mt-3 flex flex-col gap-3">
            {(product.delivery ?? []).map((z, i) => (
              <li key={i} className="rounded-2xl bg-surface p-4">
                <p className="font-bold">
                  {flag(z.country)} {countryName.of(z.country)}
                  {z.city ? ` · ${z.city}` : ""}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-navy/70">{z.details}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {product.description && (
        <section className="mt-5 rounded-3xl bg-white p-5 shadow-md ring-1 ring-line">
          <h2 className="font-extrabold">Description</h2>
          <p className="mt-2 whitespace-pre-line leading-relaxed text-navy/75">{product.description}</p>
        </section>
      )}

      {specs.length > 0 && (
        <section className="mt-5 rounded-3xl bg-white p-5 shadow-md ring-1 ring-line">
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

      {isOwner && (
        <a href={`/dashboard/produit/modifier?id=${product.id}`} className="mt-6 flex items-center justify-center gap-2 rounded-2xl bg-navy py-4 font-extrabold text-white shadow-lg shadow-navy/20 transition active:scale-[0.98]">
          ✎ Modifier mon produit
        </a>
      )}

      <div className="mt-4 grid grid-cols-2 gap-3">
        <button
          onClick={share}
          disabled={!referral}
          className="rounded-2xl border-2 border-brand/20 py-4 font-bold text-brand disabled:opacity-40"
        >
          Partager
        </button>
        <button
          onClick={() => setOrdering(true)}
          className="rounded-2xl bg-green py-4 font-extrabold text-navy shadow-lg shadow-navy/20 active:scale-[0.98]"
        >
          {product.kind === "physique" ? "Précommander" : "Acheter"}
        </button>
      </div>

      {ordering && <OrderSheet product={product} onClose={() => setOrdering(false)} />}

      {toast && (
        <div className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-navy px-5 py-2.5 text-sm font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}
    </>
  );
}
