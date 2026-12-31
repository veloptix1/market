"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";
import { supabase } from "@/lib/supabase";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      if (!supabase) {
        router.replace("/connexion");
        return;
      }
      const { data } = await supabase.auth.getSession();
      if (!data.session) router.replace("/connexion");
      else setReady(true);
    })();
  }, [router]);

  if (!ready) return <div className="flex min-h-dvh items-center justify-center text-navy/60">Chargement…</div>;

  return (
    <div className="min-h-dvh pb-24">
      <header className="sticky top-0 z-40 bg-sky-gradient text-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4">
          <a href="/dashboard" className="text-xl font-extrabold tracking-tight">MARKET</a>
          <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">Catalogue</span>
        </div>
      </header>
      <div className="mx-auto max-w-3xl px-4 pt-5">{children}</div>
      <BottomNav />
    </div>
  );
}
