"use client";

import { useEffect, useMemo, useState } from "react";
import OrderSheet from "@/components/OrderSheet";
import { flag } from "@/lib/countries";
import { errorMessage } from "@/lib/errors";
import { countryName, fetchCategories, fetchCatalog, usd, type Category, type Product } from "@/lib/products";

export default function Catalogue() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<number | null>(null);
  const [selected, setSelected] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [p, c] = await Promise.all([fetchCatalog(), fetchCategories()]);
        setProducts(p);
        setCategories(c);
      } catch (e) {
        setError(errorMessage(e));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const list = useMemo(
    () =>
      products.filter(
        (p) =>
          (category === null || p.category_id === category) &&
          p.name.toLowerCase().includes(query.trim().toLowerCase()),
      ),
    [products, category, query],
  );

  const catName = (p: Product) => categories.find((c) => c.id === p.category_id)?.name ?? null;

  const chip = (active: boolean) =>
    `shrink-0 rounded-2xl px-4 py-2 text-sm font-semibold transition ${
      active ? "bg-navy text-white shadow-md" : "bg-white text-navy ring-1 ring-line"
    }`;

  return (
    <>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Rechercher un produit"
        className="w-full rounded-2xl border border-line bg-white px-4 py-3.5 shadow-sm outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
      />

      <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1">
        <button onClick={() => setCategory(null)} className={chip(category === null)}>Tous</button>
        {categories.map((c) => (
          <button key={c.id} onClick={() => setCategory(c.id)} className={chip(category === c.id)}>
            {c.name}
          </button>
        ))}
      </div>

      {error && <p className="mt-4 rounded-2xl border border-rose/30 bg-white p-4 text-sm text-rose">{error}</p>}

      {loading ? (
        <p className="mt-6 text-navy/60">Chargement…</p>
      ) : list.length === 0 ? (
        <p className="mt-6 rounded-2xl bg-white p-6 text-center text-navy/60 shadow-sm">Aucun produit pour le moment.</p>
      ) : (
        <ul className="mt-5 grid gap-4 sm:grid-cols-2">
          {list.map((p) => (
            <li key={p.id} className="overflow-hidden rounded-3xl bg-white shadow-md ring-1 ring-line">
              <div className="relative h-36 bg-sky-gradient">
                {p.image_url ? (
                  <img src={p.image_url} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-5xl font-extrabold text-white/90">
                    {p.name.charAt(0).toUpperCase()}
                  </div>
                )}
                {catName(p) && (
                  <span className="absolute left-3 top-3 rounded-full bg-white px-3 py-1 text-xs font-bold text-orange">
                    {catName(p)}
                  </span>
                )}
              </div>

              <div className="p-5">
                <p className="text-lg font-bold">{p.name}</p>
                {p.description && <p className="mt-1 line-clamp-2 text-sm text-navy/60">{p.description}</p>}

                <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
                  <span className="rounded-full bg-surface px-3 py-1">{flag(p.origin)} {countryName.of(p.origin)}</span>
                  <span className="rounded-full bg-gold/20 px-3 py-1 text-orange">{p.lead_days} jours</span>
                </div>

                <div className="mt-4 flex items-end justify-between gap-3">
                  <p className="text-2xl font-extrabold text-brand">{usd(p.price_usd)}</p>
                  <button onClick={() => setSelected(p)} className="rounded-2xl bg-green px-5 py-3 font-extrabold text-navy shadow-md shadow-navy/10 active:scale-[0.98]">
                    Précommander
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {selected && <OrderSheet product={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
