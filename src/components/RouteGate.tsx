"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { fetchPageStatus, pageKeyForPath } from "@/lib/pages";

export default function RouteGate({ children }: { children: ReactNode }) {
  const path = usePathname();
  const key = pageKeyForPath(path);
  const [active, setActive] = useState<boolean | null>(null);

  useEffect(() => {
    if (!key) {
      setActive(true);
      return;
    }
    setActive(null);
    let cancelled = false;
    fetchPageStatus()
      .then((map) => !cancelled && setActive(map[key] ?? true))
      .catch(() => !cancelled && setActive(true));
    return () => {
      cancelled = true;
    };
  }, [key]);

  if (active === null) {
    return <div className="flex min-h-dvh items-center justify-center text-navy/50">Chargement…</div>;
  }

  if (!active) {
    return (
      <div className="flex min-h-dvh items-center justify-center p-6">
        <div className="max-w-sm rounded-3xl bg-white p-8 text-center shadow-xl ring-1 ring-line">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gold/20 text-2xl">🔒</div>
          <h1 className="text-xl font-extrabold">Page momentanément indisponible</h1>
          <p className="mt-2 text-sm text-navy/60">Cette page est désactivée pour le moment. Reviens bientôt.</p>
          <a href="/" className="mt-6 inline-block rounded-2xl bg-brand px-6 py-3 font-bold text-white">
            Retour à l'accueil
          </a>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
