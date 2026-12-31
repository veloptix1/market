"use client";

import { useEffect, useState } from "react";
import ProductEditor from "@/components/ProductEditor";
import { errorMessage } from "@/lib/errors";
import { fetchProduct, type Product } from "@/lib/products";
import { supabase } from "@/lib/supabase";

export default function Modifier() {
  const [product, setProduct] = useState<Product | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "forbidden" | "error">("loading");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const id = Number(new URLSearchParams(window.location.search).get("id"));
        if (!id) throw new Error("Produit introuvable");
        const p = await fetchProduct(id);
        if (!p) throw new Error("Produit introuvable");
        const { data } = (await supabase?.auth.getUser()) ?? { data: { user: null } };
        if (!data.user || data.user.id !== p.owner_id) {
          setState("forbidden");
          return;
        }
        setProduct(p);
        setState("ok");
      } catch (e) {
        setError(errorMessage(e));
        setState("error");
      }
    })();
  }, []);

  if (state === "loading") return <p className="text-navy/60">Chargement…</p>;

  if (state !== "ok" || !product) {
    return (
      <div className="rounded-3xl bg-white p-8 text-center shadow-md ring-1 ring-line">
        <p className="font-bold text-rose">
          {state === "forbidden" ? "Seul le propriétaire peut modifier ce produit." : error ?? "Produit introuvable"}
        </p>
        <a href="/dashboard" className="mt-4 inline-block font-bold text-brand">← Retour au catalogue</a>
      </div>
    );
  }

  return (
    <>
      <a href={`/dashboard/produit?id=${product.id}`} className="mb-4 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-brand shadow-sm ring-1 ring-line">
        ← Produit
      </a>
      <ProductEditor product={product} />
    </>
  );
}
