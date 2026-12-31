"use client";

import { useEffect, useState } from "react";
import { errorMessage } from "@/lib/errors";
import { usd } from "@/lib/products";
import { supabase } from "@/lib/supabase";

type Stats = { referrals: number; pending_usd: number; paid_usd: number };
type Commission = { id: number; amount_usd: number; status: string; created_at: string };

export default function Gains() {
  const [stats, setStats] = useState<Stats>({ referrals: 0, pending_usd: 0, paid_usd: 0 });
  const [items, setItems] = useState<Commission[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        if (!supabase) throw new Error("Supabase non configuré");
        const { data, error } = await supabase.rpc("my_referral_stats");
        if (error) throw error;
        const row = (data as Stats[] | null)?.[0];
        if (row) setStats({ referrals: row.referrals, pending_usd: Number(row.pending_usd), paid_usd: Number(row.paid_usd) });

        const { data: rows, error: rowsErr } = await supabase
          .from("commissions")
          .select("id,amount_usd,status,created_at")
          .order("created_at", { ascending: false });
        if (rowsErr) throw rowsErr;
        setItems((rows ?? []) as Commission[]);
      } catch (e) {
        setError(errorMessage(e));
      }
    })();
  }, []);

  return (
    <>
      <h1 className="mb-5 text-2xl font-extrabold">Mes gains</h1>
      {error && <p className="mb-4 rounded-2xl bg-white p-4 text-sm text-rose shadow-sm">{error}</p>}

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-3xl bg-sky-gradient p-5 text-white shadow-lg">
          <p className="text-sm text-white/80">Filleuls</p>
          <p className="mt-2 text-3xl font-extrabold">{stats.referrals}</p>
        </div>
        <div className="rounded-3xl bg-gold p-5 text-navy shadow-lg">
          <p className="text-sm font-semibold">En attente</p>
          <p className="mt-2 text-3xl font-extrabold">{usd(stats.pending_usd)}</p>
        </div>
        <div className="col-span-2 rounded-3xl bg-green p-5 text-navy shadow-lg">
          <p className="text-sm font-semibold">Gains payés</p>
          <p className="mt-2 text-3xl font-extrabold">{usd(stats.paid_usd)}</p>
        </div>
      </div>

      <h2 className="mb-3 mt-8 font-bold">Historique</h2>
      {items.length === 0 ? (
        <p className="rounded-2xl bg-white p-6 text-center text-sm text-navy/60 shadow-sm">
          Aucun gain pour le moment. Partage tes liens dans l'onglet Publier : tes gains apparaîtront ici.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((c) => (
            <li key={c.id} className="flex items-center justify-between rounded-2xl bg-white p-4 shadow-sm ring-1 ring-line">
              <div>
                <p className="font-bold">{usd(c.amount_usd)}</p>
                <p className="text-xs text-navy/60">{new Date(c.created_at).toLocaleDateString("fr-FR")}</p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${c.status === "paid" ? "bg-green/15 text-navy" : "bg-gold/20 text-orange"}`}>
                {c.status === "paid" ? "Payé" : "En attente"}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
