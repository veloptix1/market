"use client";

import { useState } from "react";
import { flag } from "@/lib/countries";
import { errorMessage } from "@/lib/errors";
import { countryName, finalPrice, KIND_LABEL, money, type Product } from "@/lib/products";
import { supabase } from "@/lib/supabase";

export default function OrderSheet({ product, onClose }: { product: Product; onClose: () => void }) {
  const zones = product.delivery ?? [];
  const physical = product.kind === "physique";
  const [zone, setZone] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const current = zones[zone];
  const unit = finalPrice(product);
  const total = unit * (physical ? quantity : 1);
  const deposit = Math.round(total * 0.3);

  const submit = async () => {
    if (!supabase || !current) return;
    setBusy(true);
    setError(null);
    const { error } = await supabase.from("orders").insert({
      product_id: product.id,
      destination: current.country,
      quantity: physical ? quantity : 1,
      city: current.city || null,
      zone_note: current.details,
    });
    setBusy(false);
    if (error) return setError(errorMessage(error));
    setDone(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-navy/40 backdrop-blur-sm" onClick={onClose}>
      <div className="max-h-[90dvh] w-full overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-5 h-1.5 w-12 rounded-full bg-line" />

        {done ? (
          <div className="py-6 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green text-3xl text-navy">✓</div>
            <h2 className="text-xl font-extrabold">{physical ? "Précommande enregistrée" : "Commande enregistrée"}</h2>
            <p className="mt-2 text-navy/60">Tu peux la suivre dans l'onglet Précom.</p>
            <button onClick={onClose} className="mt-6 w-full rounded-2xl bg-brand py-4 font-bold text-white">Fermer</button>
          </div>
        ) : (
          <>
            <h2 className="text-xl font-extrabold">{product.name}</h2>
            <p className="mt-1 text-sm text-navy/60">
              {money(unit)} · {KIND_LABEL[product.kind]}
              {physical && ` · livraison en ${product.lead_days} jours`}
            </p>

            {physical && (
              <div className="mt-6">
                <p className="mb-2 text-sm font-bold">Quantité</p>
                <div className="flex items-center gap-4">
                  <button onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="h-12 w-12 rounded-2xl bg-surface text-xl font-bold">−</button>
                  <span className="w-10 text-center text-xl font-extrabold">{quantity}</span>
                  <button onClick={() => setQuantity((q) => Math.min(999, q + 1))} className="h-12 w-12 rounded-2xl bg-surface text-xl font-bold">+</button>
                </div>
              </div>
            )}

            <div className="mt-6">
              <p className="mb-2 text-sm font-bold">{physical ? "Livraison" : "Accès"}</p>
              <div className="flex flex-col gap-2">
                {zones.map((z, i) => (
                  <button
                    key={i}
                    onClick={() => setZone(i)}
                    className={`rounded-2xl p-4 text-left transition ${zone === i ? "bg-brand text-white shadow-md shadow-brand/30" : "bg-surface text-navy"}`}
                  >
                    <p className="font-bold">
                      {flag(z.country)} {countryName.of(z.country)}
                      {z.city ? ` · ${z.city}` : ""}
                    </p>
                    <p className={`mt-1 text-sm ${zone === i ? "text-white/85" : "text-navy/60"}`}>{z.details}</p>
                  </button>
                ))}
                {zones.length === 0 && <p className="text-sm text-navy/60">Aucune zone de livraison renseignée.</p>}
              </div>
            </div>

            <div className="mt-6 space-y-2 rounded-2xl bg-surface p-4 text-sm">
              <div className="flex justify-between"><span className="text-navy/60">Total</span><span className="font-bold">{money(total)}</span></div>
              <div className="flex justify-between"><span className="text-navy/60">Acompte (30 %)</span><span className="font-bold text-orange">{money(deposit)}</span></div>
              <div className="flex justify-between"><span className="text-navy/60">Solde</span><span className="font-bold">{money(total - deposit)}</span></div>
            </div>

            {error && <p className="mt-4 rounded-2xl bg-rose/10 p-3 text-sm font-medium text-rose">{error}</p>}

            <button
              onClick={submit}
              disabled={busy || !current}
              className="mt-6 w-full rounded-2xl bg-green py-4 text-lg font-extrabold text-navy shadow-lg shadow-navy/20 transition active:scale-[0.98] disabled:opacity-50"
            >
              {busy ? "Envoi…" : physical ? "Confirmer la précommande" : "Confirmer l'achat"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
