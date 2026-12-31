"use client";

import AppHome from "@/components/AppHome";
import { usePlatform } from "@/lib/platform";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import NewsCarousel from "@/components/NewsCarousel";
import Onboarding from "@/components/Onboarding";
import { AppName } from "@/components/AppName";
import { flag } from "@/lib/countries";
import { errorMessage } from "@/lib/errors";
import { fetchOnboarding, onboardingVersion, type OnboardingScreen } from "@/lib/onboarding";
import { countryName, discountPct, fetchFeatured, finalPrice, money, photosOf, type Product } from "@/lib/products";

function FeaturedCard({ p, index }: { p: Product; index: number }) {
  const photo = photosOf(p)[0];
  const pct = discountPct(p);
  return (
    <a
      href={`/dashboard/produit?id=${p.id}`}
      style={{ animationDelay: `${index * 80}ms` }}
      className="group animate-fade-up relative block aspect-[3/4] w-44 shrink-0 snap-start overflow-hidden rounded-[1.75rem] bg-navy shadow-md ring-1 ring-line transition duration-300 hover:-translate-y-1 hover:shadow-2xl"
    >
      {photo ? (
        <img src={photo} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-sky-gradient text-5xl font-extrabold text-white/90">{p.name.charAt(0).toUpperCase()}</div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/25 to-transparent" />
      {pct > 0 && <span className="absolute left-3 top-3 rounded-full bg-rose px-2.5 py-1 text-[11px] font-extrabold text-white shadow-lg shadow-rose/40">-{pct}%</span>}
      <div className="absolute inset-x-0 bottom-0 p-4 text-white">
        <p className="line-clamp-2 text-sm font-extrabold leading-snug">{p.name}</p>
        <p className="mt-1 truncate text-[11px] text-white/75">{flag(p.origin)} {countryName.of(p.origin)}</p>
        <p className="mt-2 text-base font-extrabold text-gold">{money(finalPrice(p))}</p>
      </div>
    </a>
  );
}

const STEPS = [
  { icon: "🔎", title: "Choisis", text: "Parcours les produits des pays ouverts.", tone: "from-sky/35 to-brand/20" },
  { icon: "💳", title: "Précommande", text: "Un acompte de 30 % pour réserver.", tone: "from-gold/40 to-rose/20" },
  { icon: "📦", title: "Reçois", text: "Le solde se règle à l'arrivée.", tone: "from-green/35 to-sky/20" },
];

function WebHome() {
  const router = useRouter();
  const [screens, setScreens] = useState<OnboardingScreen[]>([]);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [featured, setFeatured] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const s = await fetchOnboarding();
        setScreens(s);
        if (s.length && !localStorage.getItem(`import-onboarding:${onboardingVersion(s)}`)) setShowOnboarding(true);
      } catch (e) {
        console.error("Onboarding :", errorMessage(e));
      }
    })();
    (async () => {
      try {
        setFeatured(await fetchFeatured());
      } catch (e) {
        setError(errorMessage(e));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const finishOnboarding = () => {
    localStorage.setItem(`import-onboarding:${onboardingVersion(screens)}`, "1");
    setShowOnboarding(false);
    router.push("/inscription");
  };

  return (
    <div className="min-h-dvh bg-surface">
      {showOnboarding && <Onboarding screens={screens} onDone={finishOnboarding} />}

      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 pt-5">
        <span className="text-2xl font-extrabold tracking-tight text-navy">
          <AppName dot />
        </span>
        <div className="flex items-center gap-2">
          <a href="/connexion" className="rounded-full bg-white px-4 py-2 text-sm font-bold text-brand shadow-sm ring-1 ring-line">Connexion</a>
          <a href="/inscription" className="rounded-full bg-gradient-to-r from-gold to-rose px-4 py-2 text-sm font-extrabold text-white shadow-md shadow-rose/25">Créer</a>
        </div>
      </header>

      <section className="bg-hero relative mt-5 overflow-hidden rounded-b-[2.5rem] px-5 pb-10 pt-6 text-white shadow-2xl shadow-brand/20">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 animate-blob rounded-full bg-white/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 animate-blob rounded-full bg-rose/15 blur-3xl [animation-delay:2s]" />
        <div className="relative mx-auto max-w-3xl">
          <p className="animate-fade-up text-[11px] font-bold uppercase tracking-[0.3em] text-white/70">Achète à la source</p>
          <h1 className="animate-fade-up mt-3 text-4xl font-extrabold leading-[1.05] tracking-tight [animation-delay:80ms]">
            Le marché qui<br />voyage pour toi.
          </h1>
          <p className="animate-fade-up mt-4 max-w-md text-white/85 [animation-delay:160ms]">
            Précommande les produits des pays que nous ouvrons, avec un acompte de 30 %, et reçois-les chez toi.
          </p>
          <div className="animate-fade-up mt-6 flex flex-wrap gap-3 [animation-delay:240ms]">
            <a href="/inscription" className="rounded-2xl bg-green px-6 py-3.5 font-extrabold text-navy shadow-lg shadow-navy/20 transition active:scale-95">Créer mon compte</a>
            <a href="#vedettes" className="rounded-2xl bg-white/15 px-6 py-3.5 font-bold text-white ring-1 ring-white/30 backdrop-blur transition active:scale-95">Voir les produits</a>
          </div>
          <div className="mt-7 rounded-3xl bg-white/10 p-4 ring-1 ring-white/20 backdrop-blur">
            <NewsCarousel />
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-3xl px-5 pb-16">
        <section id="vedettes" className="scroll-mt-6 pt-10">
          <div className="mb-4 flex items-end justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-navy/45">Sélection</p>
              <h2 className="text-2xl font-extrabold tracking-tight">En vedette</h2>
            </div>
            <a href="/connexion" className="text-sm font-bold text-brand">Tout voir →</a>
          </div>

          {loading ? (
            <div className="-mx-5 flex gap-4 overflow-hidden px-5">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="aspect-[3/4] w-44 shrink-0 rounded-[1.75rem] shimmer" />
              ))}
            </div>
          ) : error ? (
            <p className="rounded-2xl bg-white p-5 text-sm text-rose shadow-sm">{error}</p>
          ) : featured.length === 0 ? (
            <p className="rounded-[1.75rem] bg-white p-6 text-center text-navy/60 shadow-sm ring-1 ring-line">Les produits en vedette arrivent bientôt.</p>
          ) : (
            <div className="-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-3">
              {featured.map((p, i) => (
                <FeaturedCard key={p.id} p={p} index={i} />
              ))}
            </div>
          )}
        </section>

        <section className="pt-10">
          <h2 className="mb-4 text-2xl font-extrabold tracking-tight">Comment ça marche</h2>
          <ul className="flex flex-col gap-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="animate-fade-up flex items-center gap-4 rounded-[1.75rem] bg-white p-5 shadow-md ring-1 ring-line" style={{ animationDelay: `${i * 90}ms` }}>
                <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-2xl ${s.tone}`}>{s.icon}</span>
                <div>
                  <p className="font-extrabold">{s.title}</p>
                  <p className="text-sm text-navy/65">{s.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-12 rounded-[2rem] bg-sky-gradient p-6 text-white shadow-xl shadow-brand/25">
          <p className="text-xl font-extrabold">Prêt à commander ?</p>
          <p className="mt-1 text-sm text-white/85">Crée ton compte en deux minutes.</p>
          <a href="/inscription" className="mt-5 inline-block rounded-2xl bg-white px-6 py-3 font-extrabold text-brand shadow-lg">Créer mon compte</a>
        </div>

        <footer className="mt-10 flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs text-navy/50">
          <a href="/conditions" className="font-semibold text-brand">Conditions</a>
          <a href="/confidentialite" className="font-semibold text-brand">Confidentialité</a>
          <span>© 2026 <AppName /></span>
        </footer>
      </main>
    </div>
  );
}

export default function Home() {
  const platform = usePlatform();
  if (platform === "unknown") return <div className="min-h-dvh shimmer" />;
  if (platform === "native") return <AppHome />;
  return <WebHome />;
}
