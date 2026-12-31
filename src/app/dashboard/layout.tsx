"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";
import { AppName } from "@/components/AppName";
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

  if (!ready) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-surface">
        <AppName className="text-3xl font-extrabold tracking-tight text-brand" />
        <div className="relative h-1.5 w-40 overflow-hidden rounded-full bg-line">
          <div className="loader-bar absolute inset-y-0 left-0 w-1/3 rounded-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh pb-24">
      <div className="mx-auto max-w-3xl px-4 pt-0">{children}</div>
      <BottomNav />
    </div>
  );
}
