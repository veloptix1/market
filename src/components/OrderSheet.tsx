"use client";

import { useEffect, useState } from "react";
import { flag, type Country } from "@/lib/countries";
import { errorMessage } from "@/lib/errors";
import { finalPrice, usd, type Product } from "@/lib/products";
import { supabase } from "@/lib/supabase";

export default function OrderSheet({
  product,
  onClose,
}: {
  product: Product;
  onClose: () => void;
}) {
  const [destinations, setDestinations] = useState<Country[]>([]);
  const [destination, setDestination] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    (async () => {
      if (!supabase) return;
      const { data, error } = await supabase
        .from("countries")
        .select("code,name,dial_code,active")
        .eq("active", true)
        .eq("ship_open", true)
        .order("name");
      if (error) return setError(errorMessage(error));
      const list = (data ?? []) as Country[];
      setDestinations(list);
      if (list[0]) setDestination(list[0].code);
    })();
  }, []);

  const total = finalPrice(product) * quantity;
  const deposit = total * 0.3;

  const submit = async () => {
    if (!supabase || !destination) return;
    setBusy(true);
    setError(null);
    const { error } = await supabase.from("orders").insert({ product_id: product.id, destination, quantity });
    setBusy(false);
    if (error) return setError(errorMessage(error));
    setDone(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-navy/40 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-h-[90dvh] overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-5 h-1.5 w-12 rounded-full bg-line" />

        {done ? (
          <div className="py-6 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green text-3xl text-navy">✓</div>
            <h2 className="text-xl font-extrabold">Précommande enregistrée</h2>
            <p className="mt-2 text-navy/60">Tu peux la suivre dans l'onglet Précom.</p>
            <button onClick={onClose} className="mt-6 w-full rounded-2xl bg-brand py-4 font-bold text-white">Fermer</button>
          </div>
        ) : (
          <>
            <h2 className="text-xl font-extrabold">{product.name}</h2>
            <p className="mt-1 text-sm text-navy/60">{usd(finalPrice(product))} l'unité · livraison en {product.lead_days} jours</p>

            <div className="mt-6">
              <p className="mb-2 text-sm font-bold">Quantité</p>
              <div className="flex items-center gap-4">
                <button onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="h-12 w-12 rounded-2xl bg-surface text-xl font-bold">−</button>
                <span className="w-10 text-center text-xl font-extrabold">{quantity}</span>
                <button onClick={() => setQuantity((q) => Math.min(999, q + 1))} className="h-12 w-12 rounded-2xl bg-surface text-xl font-bold">+</button>
              </div>
            </div>

            <div className="mt-6">
              <p className="mb-2 text-sm font-bold">Livrer en</p>
              <div className="flex flex-wrap gap-2">
                {destinations.map((c) => (
                  <button
                    key={c.code}
                    onClick={() => setDestination(c.code)}
                    className={`rounded-2xl px-4 py-2.5 text-sm font-semibold transition ${
                      destination === c.code ? "bg-brand text-white shadow-md shadow-brand/30" : "bg-surface text-navy"
                    }`}
                  >
                    {flag(c.code)} {c.name}
                  </button>
                ))}
                {destinations.length === 0 && <p className="text-sm text-navy/60">Aucun pays de livraison ouvert.</p>}
              </div>
            </div>

            <div className="mt-6 space-y-2 rounded-2xl bg-surface p-4 text-sm">
              <div className="flex justify-between"><span className="text-navy/60">Total</span><span className="font-bold">{usd(total)}</span></div>
              <div className="flex justify-between"><span className="text-navy/60">Acompte (30 %)</span><span className="font-bold text-orange">{usd(deposit)}</span></div>
              <div className="flex justify-between"><span className="text-navy/60">Solde à l'arrivée</span><span className="font-bold">{usd(total - deposit)}</span></div>
            </div>

            {error && <p className="mt-4 rounded-2xl bg-rose/10 p-3 text-sm font-medium text-rose">{error}</p>}

            <button
              onClick={submit}
              disabled={busy || !destination}
              className="mt-6 w-full rounded-2xl bg-green py-4 text-lg font-extrabold text-navy shadow-lg shadow-navy/20 transition active:scale-[0.98] disabled:opacity-50"
            >
              {busy ? "Envoi…" : "Confirmer la précommande"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
