"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import NewsCarousel from "@/components/NewsCarousel";
import Onboarding from "@/components/Onboarding";
import { AppLogo, AppName } from "@/components/AppName";
import { errorMessage } from "@/lib/errors";
import { fetchOnboarding, onboardingVersion, type OnboardingScreen } from "@/lib/onboarding";
import { fetchFeatured, finalPrice, money, photosOf, type Product } from "@/lib/products";

const STEPS = [
  { icon: "🔎", title: "Choisis", text: "Pays ouverts", tone: "from-sky/50 to-brand/30" },
  { icon: "💳", title: "Précommande", text: "Acompte 30 %", tone: "from-gold/50 to-rose/30" },
  { icon: "📦", title: "Reçois", text: "Solde à l'arrivée", tone: "from-green/50 to-sky/30" },
];

export default function AppHome() {
  const router = useRouter();
  const [screens, setScreens] = useState<OnboardingScreen[]>([]);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [featured, setFeatured] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchOnboarding()
      .then((s) => {
        setScreens(s);
        if (s.length && !localStorage.getItem(`import-onboarding:${onboardingVersion(s)}`)) setShowOnboarding(true);
      })
      .catch((e) => console.error("Onboarding :", errorMessage(e)));
    fetchFeatured()
      .then(setFeatured)
      .catch((e) => setError(errorMessage(e)))
      .finally(() => setLoading(false));
  }, []);

  const finishOnboarding = () => {
    localStorage.setItem(`import-onboarding:${onboardingVersion(screens)}`, "1");
    setShowOnboarding(false);
    router.push("/inscription");
  };

  return (
    <div className="-mx-4 min-h-dvh bg-surface pb-12">
      {showOnboarding && <Onboarding screens={screens} onDone={finishOnboarding} />}

      <header className="flex items-center justify-between px-5 pb-2 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
        <div className="flex items-center gap-2.5">
          <AppLogo className="h-9 w-9" />
          <AppName className="text-xl font-extrabold tracking-tight" dot />
        </div>
        <a href="/connexion" className="rounded-full bg-white px-4 py-2 text-sm font-bold text-brand shadow-sm ring-1 ring-line">Connexion</a>
      </header>

      <section className="mx-4 mt-3 overflow-hidden rounded-[2rem] bg-hero p-5 text-white shadow-2xl shadow-brand/25">
        <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-white/70">Achète à la source</p>
        <h1 className="mt-2 text-3xl font-black leading-[1.05] tracking-tight">Le marché qui voyage pour toi.</h1>
        <p className="mt-3 text-sm leading-relaxed text-white/85">Précommande, paie un acompte de 30 % et reçois chez toi.</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <a href="/inscription" className="rounded-2xl bg-green py-3.5 text-center font-extrabold text-navy shadow-lg shadow-navy/20 active:scale-95">Créer mon compte</a>
          <a href="#vedettes" className="rounded-2xl bg-white/15 py-3.5 text-center font-bold text-white ring-1 ring-white/30 active:scale-95">Voir</a>
        </div>
        <div className="mt-5 rounded-3xl bg-white/10 p-4 ring-1 ring-white/20">
          <NewsCarousel />
        </div>
      </section>

      <section className="mt-6 px-4">
        <div className="grid grid-cols-3 gap-2.5">
          {STEPS.map((s) => (
            <div key={s.title} className={`rounded-3xl bg-gradient-to-br p-3.5 text-center shadow-sm ring-1 ring-line ${s.tone}`}>
              <span className="text-2xl">{s.icon}</span>
              <p className="mt-2 text-sm font-extrabold leading-tight">{s.title}</p>
              <p className="mt-0.5 text-[11px] text-navy/65">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="vedettes" className="scroll-mt-4 mt-8">
        <div className="mb-3 flex items-end justify-between px-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-navy/45">Sélection</p>
            <h2 className="text-2xl font-extrabold tracking-tight">En vedette</h2>
          </div>
        </div>
        {loading ? (
          <div className="flex gap-3 overflow-hidden px-5">
            {[0, 1].map((i) => <div key={i} className="aspect-[4/5] w-[62%] shrink-0 rounded-[1.75rem] shimmer" />)}
          </div>
        ) : error ? (
          <p className="mx-5 rounded-2xl bg-white p-4 text-sm text-rose shadow-sm">{error}</p>
        ) : featured.length === 0 ? (
          <p className="mx-5 rounded-[1.75rem] bg-white p-6 text-center text-navy/60 shadow-sm ring-1 ring-line">Les produits en vedette arrivent bientôt.</p>
        ) : (
          <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {featured.map((p) => (
              <a key={p.id} href={`/dashboard/produit?id=${p.id}`} className="relative aspect-[4/5] w-[62%] shrink-0 snap-start overflow-hidden rounded-[1.75rem] bg-navy shadow-lg">
                {photosOf(p)[0] ? (
                  <img src={photosOf(p)[0]} alt="" className="absolute inset-0 h-full w-full object-cover" />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center bg-sky-gradient text-6xl font-extrabold text-white/90">{p.name.charAt(0)}</div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                  <p className="line-clamp-2 text-sm font-extrabold leading-snug">{p.name}</p>
                  <p className="mt-1 text-base font-extrabold text-gold">{money(finalPrice(p))}</p>
                </div>
              </a>
            ))}
          </div>
        )}
      </section>

      <footer className="mt-10 flex justify-center gap-5 text-xs text-navy/50">
        <a href="/conditions" className="font-semibold text-brand">Conditions</a>
        <a href="/confidentialite" className="font-semibold text-brand">Confidentialité</a>
      </footer>
    </div>
  );
}
