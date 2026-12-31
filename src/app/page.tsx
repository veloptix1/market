"use client";

import { useEffect, useState } from "react";
import Onboarding from "@/components/Onboarding";
import { fetchOnboarding, onboardingVersion, type OnboardingScreen } from "@/lib/onboarding";
import { supabase } from "@/lib/supabase";

type Product = { id: number; name: string; origin: string; price_usd: number; lead_days: number };

const countries = new Intl.DisplayNames(["fr"], { type: "region" });
const usd = (n: number) => n.toLocaleString("fr-FR", { style: "currency", currency: "USD" });

export default function Home() {
  const [screens, setScreens] = useState<OnboardingScreen[]>([]);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const s = await fetchOnboarding();
        setScreens(s);
        if (s.length && !localStorage.getItem(`import-onboarding:${onboardingVersion(s)}`)) {
          setShowOnboarding(true);
        }
        if (supabase) {
          const { data, error } = await supabase
            .from("products")
            .select("id,name,origin,price_usd,lead_days")
            .eq("active", true)
            .order("id");
          if (error) throw error;
          setProducts(data ?? []);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "Erreur de chargement");
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const finishOnboarding = () => {
    localStorage.setItem(`import-onboarding:${onboardingVersion(screens)}`, "1");
    setShowOnboarding(false);
  };

  return (
    <>
      {showOnboarding && <Onboarding screens={screens} onDone={finishOnboarding} />}
      <main className="mx-auto max-w-3xl p-4">
        <header className="py-4">
          <h1 className="text-2xl font-extrabold">Import</h1>
        </header>

        {error && <p className="text-red-600">{error}</p>}

        {!ready ? (
          <p className="opacity-70">Chargement…</p>
        ) : products.length === 0 ? (
          <p className="opacity-70">La boutique arrive bientôt.</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {products.map((p) => (
              <li key={p.id} className="rounded-xl border p-4">
                <p className="font-semibold">{p.name}</p>
                <p className="text-sm opacity-70">
                  Depuis {countries.of(p.origin)} · {p.lead_days} jours
                </p>
                <p className="mt-2 font-bold">{usd(p.price_usd)}</p>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
