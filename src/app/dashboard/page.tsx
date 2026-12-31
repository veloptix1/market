"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import NewsCarousel from "@/components/NewsCarousel";
import { AppName } from "@/components/AppName";
import AppCatalogue from "@/components/AppCatalogue";
import { usePlatform } from "@/lib/platform";
import { fetchCatalogPartners, promoActive, trackClick, type AffiliateLink } from "@/lib/affiliate";
import { flag } from "@/lib/countries";
import { errorMessage } from "@/lib/errors";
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

type Item = { kind: "product"; key: string; p: Product } | { kind: "partner"; key: string; l: AffiliateLink };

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
  return <div className="aspect-[3/4] rounded-[1.75rem] shimmer" />;
}

function CategoryBubble({ label, initial, active, onClick }: { label: string; initial: string; active: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex shrink-0 flex-col items-center gap-2 transition active:scale-95">
      <span className={`flex h-16 w-16 items-center justify-center rounded-full p-[3px] transition ${active ? "bg-gradient-to-br from-sky via-brand to-rose shadow-lg shadow-brand/30" : "bg-line"}`}>
        <span className="flex h-full w-full items-center justify-center rounded-full bg-white text-xl font-extrabold text-brand">{initial}</span>
      </span>
      <span className={`max-w-[5.5rem] truncate text-xs font-bold ${active ? "text-brand" : "text-navy/60"}`}>{label}</span>
    </button>
  );
}

function ProductCard({ p, index, catName }: { p: Product; index: number; catName: string | null }) {
  const photo = photosOf(p)[0];
  const pct = discountPct(p);
  return (
    <a
      href={`/dashboard/produit?id=${p.id}`}
      style={{ animationDelay: `${Math.min(index, 11) * 60}ms` }}
      className="group animate-fade-up relative block aspect-[3/4] overflow-hidden rounded-[1.75rem] bg-navy shadow-md ring-1 ring-line transition duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-navy/20 active:scale-[0.98]"
    >
      {photo ? (
        <img src={photo} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-sky-gradient text-6xl font-extrabold text-white/90">{p.name.charAt(0).toUpperCase()}</div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/25 to-transparent" />
      {pct > 0 && <span className="absolute left-3 top-3 rounded-full bg-rose px-2.5 py-1 text-[11px] font-extrabold text-white shadow-lg shadow-rose/40">-{pct}%</span>}
      {catName && <span className="absolute right-3 top-3 max-w-[60%] truncate rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold text-navy backdrop-blur">{catName}</span>}
      <div className="absolute inset-x-0 bottom-0 p-4 text-white">
        <p className="line-clamp-2 text-base font-extrabold leading-snug">{p.name}</p>
        <p className="mt-1 truncate text-[11px] text-white/75">{flag(p.origin)} {countryName.of(p.origin)} · {KIND_LABEL[p.kind]}</p>
        <div className="mt-3 flex items-end justify-between gap-2">
          <div>
            <p className="text-lg font-extrabold text-gold">{money(finalPrice(p))}</p>
            {pct > 0 && <p className="text-[11px] text-white/60 line-through">{money(p.price_fcfa)}</p>}
          </div>
          <span className="rounded-full bg-white px-3 py-1.5 text-xs font-extrabold text-brand">Voir</span>
        </div>
      </div>
    </a>
  );
}

function PartnerCard({ l, index, catName }: { l: AffiliateLink; index: number; catName: string | null }) {
  const promo = promoActive(l);
  return (
    <a
      href={l.url}
      target="_blank"
      rel="sponsored noopener noreferrer"
      onClick={() => trackClick(l.id)}
      style={{ animationDelay: `${Math.min(index, 11) * 60}ms` }}
      className="group animate-fade-up relative block aspect-[3/4] overflow-hidden rounded-[1.75rem] bg-navy shadow-md ring-1 ring-gold/40 transition duration-300 hover:-translate-y-1 hover:shadow-2xl active:scale-[0.98]"
    >
      {l.image_url ? (
        <img src={l.image_url} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-gold via-orange to-rose text-6xl font-extrabold text-white/90">{l.title.charAt(0).toUpperCase()}</div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/25 to-transparent" />
      <span className="absolute left-3 top-3 rounded-full bg-gold px-2.5 py-1 text-[10px] font-extrabold text-navy shadow-lg">Partenaire</span>
      {promo && l.promo_label && (
        <span className="absolute right-3 top-3 rounded-full bg-rose px-2.5 py-1 text-[11px] font-extrabold text-white shadow-lg shadow-rose/40">{l.promo_label}</span>
      )}
      {!promo && catName && <span className="absolute right-3 top-3 max-w-[60%] truncate rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold text-navy backdrop-blur">{catName}</span>}
      <div className="absolute inset-x-0 bottom-0 p-4 text-white">
        <p className="line-clamp-2 text-base font-extrabold leading-snug">{l.title}</p>
        <p className="mt-1 truncate text-[11px] text-white/75">{l.platform}{l.price_label ? ` · ${l.price_label}` : ""}</p>
        <span className="mt-3 inline-block rounded-full bg-white px-3 py-1.5 text-xs font-extrabold text-brand">Voir sur {l.platform} →</span>
      </div>
    </a>
  );
}

function WebCatalogue() {
  const [products, setProducts] = useState<Product[]>([]);
  const [partners, setPartners] = useState<AffiliateLink[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<number | null>(null);
  const [onlyPromo, setOnlyPromo] = useState(false);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const gridTop = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    (async () => {
      try {
        const [p, c, pa] = await Promise.all([fetchCatalog(), fetchCategories(), fetchCatalogPartners()]);
        setProducts(p);
        setCategories(c);
        setPartners(pa);
      } catch (e) {
        setError(errorMessage(e));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const items = useMemo<Item[]>(() => {
    const list: Item[] = products.map((p) => ({ kind: "product", key: `p${p.id}`, p }));
    const sorted = [...partners].sort((a, b) => a.catalog_position - b.catalog_position);
    sorted.forEach((l) => {
      const at = Math.min(Math.max(0, l.catalog_position), list.length);
      list.splice(at, 0, { kind: "partner", key: `l${l.id}`, l });
    });
    const q = query.trim().toLowerCase();
    return list.filter((it) => {
      const cat = it.kind === "product" ? it.p.category_id : it.l.category_id;
      const name = it.kind === "product" ? it.p.name : it.l.title;
      const promo = it.kind === "product" ? discountPct(it.p) > 0 : promoActive(it.l);
      return (category === null || cat === category) && (!onlyPromo || promo) && name.toLowerCase().includes(q);
    });
  }, [products, partners, category, onlyPromo, query]);

  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const visible = items.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const catName = (id: number | null) => categories.find((c) => c.id === id)?.name ?? null;

  const goTo = (n: number) => {
    setPage(n);
    gridTop.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const pickCategory = (id: number | null) => {
    setCategory(id);
    setPage(1);
  };

  return (
    <div className="animate-fade-up pb-4">
      <header className="flex items-center justify-between pt-4">
        <span className="text-2xl font-extrabold tracking-tight text-navy"><AppName dot /></span>
        <div className="flex items-center gap-2">
          <button onClick={() => searchRef.current?.focus()} aria-label="Rechercher" className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-brand shadow-sm ring-1 ring-line transition active:scale-95">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          </button>
          <a href="/dashboard/publier" aria-label="Publier un produit" className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-gold to-rose text-2xl font-bold text-white shadow-lg shadow-rose/30 transition active:scale-95">+</a>
        </div>
      </header>

      <div className="mt-4 flex rounded-full bg-white p-1 shadow-sm ring-1 ring-line">
        {[
          { key: false, label: "Tous les produits" },
          { key: true, label: "Promos" },
        ].map((t) => (
          <button key={t.label} onClick={() => { setOnlyPromo(t.key); setPage(1); }} className={`flex-1 rounded-full py-2.5 text-sm font-bold transition ${onlyPromo === t.key ? "bg-brand text-white shadow-md shadow-brand/30" : "text-navy/60"}`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-4 overflow-hidden rounded-3xl bg-hero p-4 text-white shadow-lg shadow-brand/20">
        <NewsCarousel />
      </div>

      <div className="-mx-4 mt-5 flex gap-4 overflow-x-auto px-4 pb-1">
        <CategoryBubble label="Tous" initial="✦" active={category === null} onClick={() => pickCategory(null)} />
        {categories.map((c) => (
          <CategoryBubble key={c.id} label={c.name} initial={c.name.charAt(0)} active={category === c.id} onClick={() => pickCategory(c.id)} />
        ))}
      </div>

      <input
        ref={searchRef}
        value={query}
        onChange={(e) => { setQuery(e.target.value); setPage(1); }}
        placeholder="Rechercher un produit…"
        className="mt-3 w-full rounded-full border border-line bg-white px-5 py-3.5 shadow-sm outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/15"
      />

      <div ref={gridTop} className="scroll-mt-6" />

      {error && <p className="mt-6 rounded-2xl border border-rose/30 bg-white p-4 text-sm text-rose">{error}</p>}

      {loading ? (
        <div className="mt-5 grid grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : items.length === 0 ? (
        <div className="animate-pop mt-8 rounded-3xl bg-white p-10 text-center shadow-sm ring-1 ring-line">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-sky/30 to-rose/20 text-3xl">🔍</div>
          <p className="font-extrabold">Aucun produit trouvé</p>
          <p className="mt-1 text-sm text-navy/55">Essaie une autre recherche ou une autre catégorie.</p>
          <button onClick={() => { setQuery(""); setOnlyPromo(false); pickCategory(null); }} className="mt-5 rounded-2xl bg-brand px-5 py-2.5 text-sm font-bold text-white">Tout afficher</button>
        </div>
      ) : (
        <>
          <p className="mt-5 text-xs font-semibold text-navy/50">
            {(current - 1) * PAGE_SIZE + 1}–{Math.min(current * PAGE_SIZE, items.length)} sur {items.length}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-4">
            {visible.map((it, i) =>
              it.kind === "product" ? (
                <ProductCard key={it.key} p={it.p} index={i} catName={catName(it.p.category_id)} />
              ) : (
                <PartnerCard key={it.key} l={it.l} index={i} catName={catName(it.l.category_id)} />
              ),
            )}
          </div>

          {totalPages > 1 && (
            <nav className="mt-8 flex flex-wrap items-center justify-center gap-2" aria-label="Pagination">
              <button onClick={() => goTo(current - 1)} disabled={current === 1} className="h-10 rounded-xl bg-white px-4 text-sm font-bold text-navy ring-1 ring-line transition hover:ring-brand/40 disabled:opacity-40">← Précédent</button>
              {pageItems(current, totalPages).map((item, i) =>
                item === "…" ? (
                  <span key={`e${i}`} className="px-1 text-navy/40">…</span>
                ) : (
                  <button key={item} onClick={() => goTo(item)} aria-current={item === current ? "page" : undefined} className={`animate-pop h-10 w-10 rounded-xl text-sm font-bold transition duration-300 ${item === current ? "scale-110 bg-brand text-white shadow-lg shadow-brand/30" : "bg-white text-navy ring-1 ring-line hover:ring-brand/40"}`}>
                    {item}
                  </button>
                ),
              )}
              <button onClick={() => goTo(current + 1)} disabled={current === totalPages} className="h-10 rounded-xl bg-white px-4 text-sm font-bold text-navy ring-1 ring-line transition hover:ring-brand/40 disabled:opacity-40">Suivant →</button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}

export default function Catalogue() {
  const platform = usePlatform();
  if (platform === "unknown") return <div className="min-h-dvh shimmer" />;
  if (platform === "native") return <AppCatalogue />;
  return <WebCatalogue />;
}
