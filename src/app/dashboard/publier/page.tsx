"use client";

import { useEffect, useState } from "react";
import { errorMessage } from "@/lib/errors";
import { fetchCatalog, usd, type Product } from "@/lib/products";
import { supabase } from "@/lib/supabase";

export default function Publier() {
  const [products, setProducts] = useState<Product[]>([]);
  const [code, setCode] = useState<string | null>(null);
  const [copied, setCopied] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [list, me] = await Promise.all([
          fetchCatalog(),
          (async () => {
            if (!supabase) return null;
            const { data } = await supabase.auth.getUser();
            if (!data.user) return null;
            const { data: profile } = await supabase
              .from("profiles")
              .select("referral_code")
              .eq("user_id", data.user.id)
              .maybeSingle();
            return profile?.referral_code ?? null;
          })(),
        ]);
        setProducts(list);
        setCode(me);
      } catch (e) {
        setError(errorMessage(e));
      }
    })();
  }, []);

  const linkFor = () => `${window.location.origin}/inscription?ref=${code ?? ""}`;
  const messageFor = (p: Product) =>
    `${p.name} · ${usd(p.price_usd)} · livraison en ${p.lead_days} jours\nCommande sur Import : ${linkFor()}`;

  const copy = async (p: Product) => {
    await navigator.clipboard.writeText(messageFor(p));
    setCopied(p.id);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <>
      <h1 className="mb-2 text-2xl font-extrabold">Publier</h1>
      <p className="mb-5 text-sm text-navy/60">Partage un produit avec ton lien. Les commandes faites avec ton lien te sont rattachées.</p>

      {error && <p className="mb-4 rounded-2xl bg-white p-4 text-sm text-rose shadow-sm">{error}</p>}

      <div className="mb-5 rounded-3xl bg-sky-gradient p-5 text-white shadow-lg">
        <p className="text-sm text-white/80">Ton code de parrainage</p>
        <p className="mt-1 text-3xl font-extrabold tracking-[0.2em]">{code ?? "—"}</p>
      </div>

      <ul className="flex flex-col gap-4">
        {products.map((p) => (
          <li key={p.id} className="rounded-3xl bg-white p-5 shadow-md ring-1 ring-line">
            <p className="font-bold">{p.name}</p>
            <p className="text-sm text-brand font-extrabold">{usd(p.price_usd)}</p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <button onClick={() => copy(p)} disabled={!code} className="rounded-2xl bg-surface py-3 font-bold text-navy disabled:opacity-50">
                {copied === p.id ? "Copié ✓" : "Copier le lien"}
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(messageFor(p))}`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-2xl bg-green py-3 text-center font-extrabold text-navy"
              >
                WhatsApp
              </a>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
