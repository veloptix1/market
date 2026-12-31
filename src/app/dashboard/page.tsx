"use client";

import { useEffect, useMemo, useState } from "react";
import { flag } from "@/lib/countries";
import { errorMessage } from "@/lib/errors";
import {
  countryName,
  discountPct,
  fetchCatalog,
  fetchCategories,
  finalPrice,
  photosOf,
  money,
  type Category,
  type Product,
} from "@/lib/products";

export default function Catalogue() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<number | null>(null);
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
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {list.map((p) => {
            const photo = photosOf(p)[0];
            const pct = discountPct(p);
            return (
              <li key={p.id}>
                <a
                  href={`/dashboard/produit?id=${p.id}`}
                  className="block overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-line transition active:scale-[0.98]"
                >
                  <div className="relative aspect-square bg-sky-gradient">
                    {photo ? (
                      <img src={photo} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-4xl font-extrabold text-white/90">
                        {p.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    {pct > 0 && (
                      <span className="absolute left-2 top-2 rounded-full bg-rose px-2 py-0.5 text-[11px] font-extrabold text-white">
                        -{pct}%
                      </span>
                    )}
                  </div>
                  <div className="p-3">
                    <p className="line-clamp-2 min-h-[2.5rem] text-sm font-bold leading-snug">{p.name}</p>
                    <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
                      <span className="text-base font-extrabold text-brand">{money(finalPrice(p))}</span>
                      {pct > 0 && <span className="text-xs text-navy/40 line-through">{money(p.price_fcfa)}</span>}
                    </div>
                    <p className="mt-1 truncate text-[11px] text-navy/50">
                      {flag(p.origin)} {countryName.of(p.origin)}
                      {catName(p) ? ` · ${catName(p)}` : ""}
                    </p>
                  </div>
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
