"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { flag } from "@/lib/countries";
import { errorMessage } from "@/lib/errors";
import NewsCarousel from "@/components/NewsCarousel";
import {
  countryName,
  discountPct,
  fetchCatalog,
  fetchCategories,
  finalPrice,
  KIND_LABEL,
  money,
  photosOf,
  type Category,
  type Product,
} from "@/lib/products";

const PAGE_SIZE = 12;

function pageItems(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const items: (number | "…")[] = [1];
  if (current > 3) items.push("…");
  for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) items.push(i);
  if (current < total - 2) items.push("…");
  items.push(total);
  return items;
}

function SkeletonCard() {
  return (
    <div className="overflow-hidden rounded-3xl bg-white ring-1 ring-line">
      <div className="aspect-square shimmer" />
      <div className="space-y-3 p-4">
        <div className="h-4 w-4/5 rounded-full shimmer" />
        <div className="h-4 w-2/5 rounded-full shimmer" />
        <div className="h-3 w-3/5 rounded-full shimmer" />
      </div>
    </div>
  );
}

function ProductCard({ p, index, catName }: { p: Product; index: number; catName: string | null }) {
  const photo = photosOf(p)[0];
  const pct = discountPct(p);
  return (
    <a
      href={`/dashboard/produit?id=${p.id}`}
      style={{ animationDelay: `${Math.min(index, 11) * 60}ms` }}
      className="group animate-fade-up block overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-line transition duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-navy/15 active:scale-[0.98]"
    >
      <div className="relative aspect-square overflow-hidden bg-sky-gradient">
        {photo ? (
          <img src={photo} alt="" loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-110" />
        ) : (
          <div className="flex h-full items-center justify-center text-5xl font-extrabold text-white/90">
            {p.name.charAt(0).toUpperCase()}
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy/35 to-transparent opacity-0 transition duration-300 group-hover:opacity-100" />
        {pct > 0 && (
          <span className="absolute left-3 top-3 rounded-full bg-rose px-2.5 py-1 text-[11px] font-extrabold text-white shadow-lg shadow-rose/40">
            -{pct}%
          </span>
        )}
        {catName && (
          <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold text-navy backdrop-blur">
            {catName}
          </span>
        )}
      </div>
      <div className="p-4">
        <p className="line-clamp-2 min-h-[2.6rem] text-sm font-bold leading-snug">{p.name}</p>
        <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
          <span className="text-base font-extrabold text-brand">{money(finalPrice(p))}</span>
          {pct > 0 && <span className="text-xs text-navy/40 line-through">{money(p.price_fcfa)}</span>}
        </div>
        <p className="mt-2 truncate text-[11px] text-navy/55">
          {flag(p.origin)} {countryName.of(p.origin)} · {KIND_LABEL[p.kind]}
        </p>
      </div>
    </a>
  );
}

export default function Catalogue() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const gridTop = useRef<HTMLDivElement>(null);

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

  const filtered = useMemo(
    () =>
      products.filter(
        (p) =>
          (category === null || p.category_id === category) &&
          p.name.toLowerCase().includes(query.trim().toLowerCase()),
      ),
    [products, category, query],
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const catName = (p: Product) => categories.find((c) => c.id === p.category_id)?.name ?? null;

  const goTo = (n: number) => {
    setPage(n);
    gridTop.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const pickCategory = (id: number | null) => {
    setCategory(id);
    setPage(1);
  };

  const chip = (active: boolean) =>
    `shrink-0 rounded-2xl px-4 py-2 text-sm font-bold transition duration-300 active:scale-95 ${
      active ? "bg-navy text-white shadow-lg shadow-navy/25" : "bg-white text-navy ring-1 ring-line hover:ring-brand/40"
    }`;

  return (
    <>
      <section className="bg-hero animate-fade-up relative -mx-4 overflow-hidden rounded-b-[2.5rem] px-5 pb-6 pt-5 text-white shadow-2xl shadow-brand/20">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 animate-blob rounded-full bg-white/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 animate-blob rounded-full bg-rose/15 blur-3xl [animation-delay:2s]" />
        <div className="relative">
          <p className="mb-3 text-base font-extrabold tracking-[0.3em] text-white">MARKET</p>
          <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-white/70">Nouveautés</p>
          <div className="mt-3">
            <NewsCarousel />
          </div>
          <p className="mt-3 text-xs font-semibold text-white/75">
            {loading ? "Chargement des produits…" : `${products.length} produit${products.length > 1 ? "s" : ""} disponible${products.length > 1 ? "s" : ""}`}
          </p>

          <div className="mt-4 rounded-full bg-white/15 p-1.5 ring-1 ring-white/30 backdrop-blur">
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Rechercher un produit…"
              className="w-full rounded-full bg-white px-5 py-3.5 text-navy shadow-inner outline-none placeholder:text-navy/40 focus:ring-4 focus:ring-white/40"
            />
          </div>
        </div>
      </section>

      <div className="relative z-10 -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1">
        <button onClick={() => pickCategory(null)} className={chip(category === null)}>Tous</button>
        {categories.map((c) => (
          <button key={c.id} onClick={() => pickCategory(c.id)} className={chip(category === c.id)}>
            {c.name}
          </button>
        ))}
      </div>

      <div ref={gridTop} className="scroll-mt-24" />

      {error && <p className="mt-6 rounded-2xl border border-rose/30 bg-white p-4 text-sm text-rose">{error}</p>}

      {loading ? (
        <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <li key={i}><SkeletonCard /></li>
          ))}
        </ul>
      ) : filtered.length === 0 ? (
        <div className="animate-pop mt-8 rounded-3xl bg-white p-10 text-center shadow-sm ring-1 ring-line">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand/10 text-3xl">🔍</div>
          <p className="font-extrabold">Aucun produit trouvé</p>
          <p className="mt-1 text-sm text-navy/55">Essaie une autre recherche ou une autre catégorie.</p>
          <button
            onClick={() => {
              setQuery("");
              pickCategory(null);
            }}
            className="mt-5 rounded-2xl bg-brand px-5 py-2.5 text-sm font-bold text-white"
          >
            Tout afficher
          </button>
        </div>
      ) : (
        <>
          <p className="mt-5 text-xs font-semibold text-navy/50">
            {(current - 1) * PAGE_SIZE + 1}–{Math.min(current * PAGE_SIZE, filtered.length)} sur {filtered.length}
          </p>
          <ul className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3">
            {visible.map((p, i) => (
              <li key={p.id}>
                <ProductCard p={p} index={i} catName={catName(p)} />
              </li>
            ))}
          </ul>

          {totalPages > 1 && (
            <nav className="mt-8 flex flex-wrap items-center justify-center gap-2" aria-label="Pagination">
              <button
                onClick={() => goTo(current - 1)}
                disabled={current === 1}
                className="h-10 rounded-xl bg-white px-4 text-sm font-bold text-navy ring-1 ring-line transition hover:ring-brand/40 disabled:opacity-40"
              >
                ← Précédent
              </button>
              {pageItems(current, totalPages).map((item, i) =>
                item === "…" ? (
                  <span key={`e${i}`} className="px-1 text-navy/40">…</span>
                ) : (
                  <button
                    key={item}
                    onClick={() => goTo(item)}
                    aria-current={item === current ? "page" : undefined}
                    className={`animate-pop h-10 w-10 rounded-xl text-sm font-bold transition duration-300 ${
                      item === current
                        ? "scale-110 bg-brand text-white shadow-lg shadow-brand/30"
                        : "bg-white text-navy ring-1 ring-line hover:ring-brand/40"
                    }`}
                  >
                    {item}
                  </button>
                ),
              )}
              <button
                onClick={() => goTo(current + 1)}
                disabled={current === totalPages}
                className="h-10 rounded-xl bg-white px-4 text-sm font-bold text-navy ring-1 ring-line transition hover:ring-brand/40 disabled:opacity-40"
              >
                Suivant →
              </button>
            </nav>
          )}
        </>
      )}
    </>
  );
}
