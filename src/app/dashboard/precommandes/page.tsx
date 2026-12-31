"use client";

import { useEffect, useState } from "react";
import { flag } from "@/lib/countries";
import { errorMessage } from "@/lib/errors";
import { STATUS_KEYS, STATUS_STEPS, money } from "@/lib/products";
import { supabase } from "@/lib/supabase";

type Row = {
  id: number;
  quantity: number;
  total_fcfa: number;
  deposit_fcfa: number;
  status: string;
  destination: string;
  created_at: string;
  products: { name: string } | null;
};

export default function Precommandes() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        if (!supabase) throw new Error("Supabase non configuré");
        const { data, error } = await supabase
          .from("orders")
          .select("id,quantity,total_fcfa,deposit_fcfa,status,destination,created_at,products(name)")
          .order("created_at", { ascending: false });
        if (error) throw error;
        setRows((data ?? []) as unknown as Row[]);
      } catch (e) {
        setError(errorMessage(e));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <p className="text-navy/60">Chargement…</p>;
  if (error) return <p className="rounded-2xl bg-white p-4 text-rose shadow-sm">{error}</p>;
  if (rows.length === 0)
    return <p className="rounded-2xl bg-white p-6 text-center text-navy/60 shadow-sm">Tu n'as encore aucune précommande.</p>;

  return (
    <>
      <h1 className="mb-4 text-2xl font-extrabold">Mes précommandes</h1>
      <ul className="flex flex-col gap-4">
        {rows.map((r) => {
          const step = Math.max(0, STATUS_KEYS.indexOf(r.status));
          return (
            <li key={r.id} className="rounded-3xl bg-white p-5 shadow-md ring-1 ring-line">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-bold">{r.quantity} × {r.products?.name ?? "Produit"}</p>
                  <p className="text-sm text-navy/60">Livraison : {flag(r.destination)} {r.destination}</p>
                </div>
                <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-bold text-brand">{STATUS_STEPS[step]}</span>
              </div>

              <div className="mt-4 flex gap-1.5">
                {STATUS_STEPS.map((_, i) => (
                  <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-green" : "bg-line"}`} />
                ))}
              </div>

              <div className="mt-4 flex justify-between text-sm">
                <span className="text-navy/60">Total {money(r.total_fcfa)}</span>
                <span className="font-bold text-orange">Acompte {money(r.deposit_fcfa)}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
