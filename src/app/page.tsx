"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Onboarding from "@/components/Onboarding";
import { errorMessage } from "@/lib/errors";
import { fetchOnboarding, onboardingVersion, type OnboardingScreen } from "@/lib/onboarding";
import { supabase } from "@/lib/supabase";

type Product = { id: number; name: string; origin: string; price_usd: number; lead_days: number };

const countries = new Intl.DisplayNames(["fr"], { type: "region" });
const usd = (n: number) => n.toLocaleString("fr-FR", { style: "currency", currency: "USD" });

export default function Home() {
  const router = useRouter();
  const [screens, setScreens] = useState<OnboardingScreen[]>([]);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [ready, setReady] = useState(false);
  const [productsError, setProductsError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const s = await fetchOnboarding();
        setScreens(s);
        if (s.length && !localStorage.getItem(`import-onboarding:${onboardingVersion(s)}`)) {
          setShowOnboarding(true);
        }
      } catch (e) {
        console.error("Onboarding :", errorMessage(e));
      }
    })();

    (async () => {
      try {
        if (!supabase) throw new Error("Supabase non configuré : variables NEXT_PUBLIC_SUPABASE_* absentes");
        const { data, error } = await supabase
          .from("products")
          .select("id,name,origin,price_usd,lead_days")
          .eq("active", true)
          .order("id");
        if (error) throw error;
        setProducts(data ?? []);
      } catch (e) {
        setProductsError(errorMessage(e));
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const finishOnboarding = () => {
    localStorage.setItem(`import-onboarding:${onboardingVersion(screens)}`, "1");
    setShowOnboarding(false);
    router.push("/inscription");
  };

  return (
    <>
      {showOnboarding && <Onboarding screens={screens} onDone={finishOnboarding} />}

      <header className="bg-sky-gradient text-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4">
          <span className="text-xl font-extrabold tracking-tight">Import</span>
          <div className="flex gap-2">
            <a href="/connexion" className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">Se connecter</a>
            <a href="/inscription" className="rounded-full bg-green px-3 py-1 text-xs font-bold text-navy">Créer un compte</a>
          </div>
        </div>
      </header>

      <section className="bg-sky-gradient px-5 pb-24 pt-6 text-white">
        <div className="mx-auto max-w-3xl">
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight">
            Achetez à la source,
            <br />
            livré chez vous.
          </h1>
          <p className="mt-3 max-w-md text-white/85">
            Précommandez les produits des pays que nous ouvrons, avec un acompte de 30 %.
          </p>
          <a href="#produits" className="mt-6 inline-block rounded-2xl bg-green px-6 py-3 font-extrabold text-navy shadow-lg shadow-navy/20">
            Voir les produits
          </a>
        </div>
      </section>

      <main id="produits" className="mx-auto -mt-14 max-w-3xl px-4 pb-16">
        {productsError && (
          <div className="mb-4 rounded-2xl border border-rose/30 bg-white p-4 text-sm shadow-sm">
            <p className="font-bold text-rose">Impossible de charger les produits</p>
            <p className="mt-1 break-words text-navy/70">{productsError}</p>
          </div>
        )}

        {!ready ? (
          <p className="rounded-2xl bg-white p-6 text-navy/60 shadow-md">Chargement…</p>
        ) : products.length === 0 && !productsError ? (
          <p className="rounded-2xl bg-white p-6 text-navy/60 shadow-md">La boutique arrive bientôt.</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {products.map((p) => (
              <li key={p.id} className="overflow-hidden rounded-2xl bg-white shadow-md ring-1 ring-line">
                <div className="h-1.5 bg-gradient-to-r from-gold via-orange to-sky" />
                <div className="p-5">
                  <span className="inline-block rounded-full bg-green/15 px-3 py-1 text-xs font-bold text-navy">
                    {countries.of(p.origin)}
                  </span>
                  <p className="mt-3 text-lg font-bold">{p.name}</p>
                  <div className="mt-4 flex items-end justify-between">
                    <p className="text-2xl font-extrabold text-brand">{usd(p.price_usd)}</p>
                    <span className="rounded-lg bg-gold/20 px-2.5 py-1 text-xs font-bold text-orange">
                      {p.lead_days} jours
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
