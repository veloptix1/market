"use client";

import { useEffect, useMemo, useState } from "react";
import NewsCarousel from "@/components/NewsCarousel";
import { useAppName } from "@/lib/app-settings";
import { fetchCatalogPartners, promoActive, trackClick, type AffiliateLink } from "@/lib/affiliate";
import { flag } from "@/lib/countries";
import { errorMessage } from "@/lib/errors";
import {
  countryName,
  discountPct,
  fetchCatalog,
  fetchCategories,
  fetchFeatured,
  finalPrice,
  money,
  photosOf,
  type Category,
  type Product,
} from "@/lib/products";

const STEP = 12;

type Card = {
  key: string;
  title: string;
  image: string | null;
  price: string;
  struck?: string;
  meta: string;
  badge?: string;
  promoBadge?: string;
  href: string;
  external: boolean;
  trackId?: number;
  categoryId: number | null;
  isPromo: boolean;
};

const productCard = (p: Product): Card => {
  const pct = discountPct(p);
  return {
    key: `p${p.id}`,
    title: p.name,
    image: photosOf(p)[0] ?? null,
    price: money(finalPrice(p)),
    struck: pct > 0 ? money(p.price_fcfa) : undefined,
    meta: `${flag(p.origin)} ${countryName.of(p.origin)} · ${p.lead_days} j`,
    promoBadge: pct > 0 ? `-${pct}%` : undefined,
    href: `/dashboard/produit?id=${p.id}`,
    external: false,
    categoryId: p.category_id,
    isPromo: pct > 0,
  };
};

const partnerCard = (l: AffiliateLink): Card => {
  const promo = promoActive(l);
  return {
    key: `l${l.id}`,
    title: l.title,
    image: l.image_url,
    price: l.price_label ?? "Voir le prix",
    meta: l.platform,
    badge: "Partenaire",
    promoBadge: promo ? l.promo_label ?? undefined : undefined,
    href: l.url,
    external: true,
    trackId: l.id,
    categoryId: l.category_id,
    isPromo: promo,
  };
};

function AppCard({ c, index }: { c: Card; index: number }) {
  const inner = (
    <>
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-surface">
        {c.image ? (
          <img src={c.image} alt="" loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center bg-sky-gradient text-4xl font-extrabold text-white/90">
            {c.title.charAt(0).toUpperCase()}
          </div>
        )}
        {c.badge && <span className="absolute left-2 top-2 rounded-lg bg-gold px-2 py-0.5 text-[10px] font-extrabold text-navy shadow">{c.badge}</span>}
        {c.promoBadge && <span className="absolute right-2 top-2 rounded-lg bg-rose px-2 py-0.5 text-[10px] font-extrabold text-white shadow">{c.promoBadge}</span>}
      </div>
      <div className="px-1 pb-1 pt-2.5">
        <p className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug">{c.title}</p>
        <div className="mt-1.5 flex flex-wrap items-baseline gap-x-1.5">
          <span className="text-base font-extrabold text-brand">{c.price}</span>
          {c.struck && <span className="text-[11px] text-navy/40 line-through">{c.struck}</span>}
        </div>
        <p className="mt-1 truncate text-[11px] text-navy/55">{c.meta}</p>
      </div>
    </>
  );
  const cls = "animate-fade-up block rounded-3xl bg-white p-2 shadow-sm ring-1 ring-line transition active:scale-[0.97]";
  const style = { animationDelay: `${Math.min(index, 11) * 40}ms` };
  return c.external ? (
    <a href={c.href} target="_blank" rel="sponsored noopener noreferrer" onClick={() => c.trackId && trackClick(c.trackId)} style={style} className={cls}>
      {inner}
    </a>
  ) : (
    <a href={c.href} style={style} className={cls}>
      {inner}
    </a>
  );
}

export default function AppCatalogue() {
  const appName = useAppName();
  const [products, setProducts] = useState<Product[]>([]);
  const [partners, setPartners] = useState<AffiliateLink[]>([]);
  const [featured, setFeatured] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [category, setCategory] = useState<number | null>(null);
  const [onlyPromo, setOnlyPromo] = useState(false);
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(STEP);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [p, c, pa, f] = await Promise.all([fetchCatalog(), fetchCategories(), fetchCatalogPartners(), fetchFeatured()]);
        setProducts(p);
        setCategories(c);
        setPartners(pa);
        setFeatured(f);
      } catch (e) {
        setError(errorMessage(e));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const cards = useMemo<Card[]>(() => {
    const list = products.map(productCard);
    [...partners]
      .sort((a, b) => a.catalog_position - b.catalog_position)
      .forEach((l) => list.splice(Math.min(Math.max(0, l.catalog_position), list.length), 0, partnerCard(l)));
    const q = query.trim().toLowerCase();
    return list.filter(
      (c) =>
        (category === null || c.categoryId === category) &&
        (!onlyPromo || c.isPromo) &&
        c.title.toLowerCase().includes(q),
    );
  }, [products, partners, category, onlyPromo, query]);

  const pick = (fn: () => void) => {
    fn();
    setShown(STEP);
  };

  const actions = [
    { label: "Promos", icon: "🔥", tone: "from-rose to-gold", onClick: () => pick(() => setOnlyPromo((v) => !v)), active: onlyPromo },
    { label: "Partenaires", icon: "🤝", tone: "from-gold to-orange", href: "/dashboard/precommandes" },
    { label: "Publier", icon: "＋", tone: "from-sky to-brand", href: "/dashboard/publier" },
    { label: "Gains", icon: "💰", tone: "from-green to-sky", href: "/dashboard/gains" },
  ];

  return (
    <div className="pb-6">
      <div className="sticky top-0 z-30 -mx-4 bg-surface/90 px-4 pb-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-sm ring-1 ring-line">
            <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-brand" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              value={query}
              onChange={(e) => pick(() => setQuery(e.target.value))}
              placeholder={`Rechercher sur ${appName}`}
              className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-navy/40"
            />
          </div>
          <a href="/dashboard/publier" aria-label="Publier" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-gold to-rose text-2xl font-bold text-white shadow-lg shadow-rose/30">＋</a>
        </div>

        <div className="mt-3 flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {[{ id: null as number | null, name: "Tout" }, ...categories.map((c) => ({ id: c.id as number | null, name: c.name }))].map((c) => (
            <button
              key={c.name}
              onClick={() => pick(() => setCategory(c.id))}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold transition ${
                category === c.id ? "bg-navy text-white shadow-md" : "bg-white text-navy ring-1 ring-line"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-4 gap-2">
        {actions.map((a) => {
          const body = (
            <>
              <span className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br text-xl text-white shadow-md ${a.tone} ${a.active ? "ring-2 ring-white" : ""}`}>{a.icon}</span>
              <span className="text-[11px] font-bold text-navy/75">{a.label}</span>
            </>
          );
          return a.href ? (
            <a key={a.label} href={a.href} className="flex flex-col items-center gap-1.5 rounded-2xl bg-white p-2.5 shadow-sm ring-1 ring-line active:scale-95">{body}</a>
          ) : (
            <button key={a.label} onClick={a.onClick} className="flex flex-col items-center gap-1.5 rounded-2xl bg-white p-2.5 shadow-sm ring-1 ring-line active:scale-95">{body}</button>
          );
        })}
      </div>

      <div className="mt-4 overflow-hidden rounded-3xl bg-hero p-4 text-white shadow-lg shadow-brand/20">
        <NewsCarousel />
      </div>

      {featured.length > 0 && (
        <section className="mt-6">
          <p className="mb-3 px-1 text-lg font-extrabold">Sélection MARKET</p>
          <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {featured.map((p) => (
              <a key={p.id} href={`/dashboard/produit?id=${p.id}`} className="relative aspect-[4/5] w-36 shrink-0 snap-start overflow-hidden rounded-3xl bg-navy shadow-md">
                {photosOf(p)[0] ? (
                  <img src={photosOf(p)[0]} alt="" className="absolute inset-0 h-full w-full object-cover" />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center bg-sky-gradient text-4xl font-extrabold text-white/90">{p.name.charAt(0)}</div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-3 text-white">
                  <p className="line-clamp-2 text-xs font-bold leading-snug">{p.name}</p>
                  <p className="mt-1 text-sm font-extrabold text-gold">{money(finalPrice(p))}</p>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      <div className="mt-6 flex items-center justify-between px-1">
        <p className="text-sm font-extrabold">{loading ? "Chargement…" : `${cards.length} résultat${cards.length > 1 ? "s" : ""}`}</p>
        {onlyPromo && <span className="rounded-full bg-rose/15 px-3 py-1 text-xs font-bold text-rose">Promos seulement</span>}
      </div>

      {error && <p className="mt-4 rounded-2xl bg-white p-4 text-sm text-rose shadow-sm">{error}</p>}

      {loading ? (
        <div className="mt-3 grid grid-cols-2 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] rounded-3xl shimmer" />
          ))}
        </div>
      ) : cards.length === 0 ? (
        <div className="mt-6 rounded-3xl bg-white p-8 text-center shadow-sm ring-1 ring-line">
          <p className="font-extrabold">Rien ici pour le moment</p>
          <p className="mt-1 text-sm text-navy/55">Essaie une autre catégorie ou retire le filtre promo.</p>
        </div>
      ) : (
        <>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {cards.slice(0, shown).map((c, i) => (
              <AppCard key={c.key} c={c} index={i} />
            ))}
          </div>
          {shown < cards.length && (
            <button onClick={() => setShown((n) => n + STEP)} className="mt-5 w-full rounded-2xl bg-white py-3.5 font-bold text-brand shadow-sm ring-1 ring-line active:scale-[0.98]">
              Voir plus de produits
            </button>
          )}
        </>
      )}
    </div>
  );
}
