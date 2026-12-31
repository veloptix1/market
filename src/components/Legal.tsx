"use client";

import type { ReactNode } from "react";
import { AppName } from "@/components/AppName";
import { goBack, usePlatform } from "@/lib/platform";

export function Legal({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  const native = usePlatform() === "native";

  if (native) {
    return (
      <div className="-mx-4 min-h-dvh bg-surface pb-12">
        <div className="bg-hero rounded-b-[2.5rem] px-5 pb-8 pt-[calc(env(safe-area-inset-top)+0.75rem)] text-white">
          <div className="flex items-center justify-between">
            <button onClick={() => goBack("/")} aria-label="Retour" className="flex h-11 w-11 items-center justify-center rounded-full bg-white/20">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="m15 6-6 6 6 6" /></svg>
            </button>
            <AppName className="text-sm font-extrabold tracking-[0.3em]" />
            <span className="h-11 w-11" />
          </div>
          <h1 className="mt-6 text-2xl font-black tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-white/75">{updated}</p>
        </div>
        <article className="legal mx-4 -mt-5 rounded-[1.75rem] bg-white p-5 shadow-xl ring-1 ring-line [&_h2]:mb-2 [&_h2]:mt-6 [&_h2]:text-base [&_h2]:font-extrabold [&_h2]:text-brand [&_p]:text-sm [&_p]:leading-relaxed [&_p]:text-navy/80">
          {children}
        </article>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-surface pb-12">
      <div className="bg-hero rounded-b-[2.5rem] px-5 pb-10 pt-5 text-white shadow-xl shadow-brand/20">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <a href="/" className="flex h-11 w-11 items-center justify-center rounded-full bg-white/20">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="m15 6-6 6 6 6" /></svg>
          </a>
          <AppName className="text-lg font-extrabold tracking-[0.3em]" />
          <span className="h-11 w-11" />
        </div>
        <h1 className="mx-auto mt-6 max-w-2xl text-3xl font-extrabold tracking-tight">{title}</h1>
        <p className="mx-auto mt-1 max-w-2xl text-sm text-white/75">{updated}</p>
      </div>
      <article className="legal mx-auto -mt-6 max-w-2xl rounded-[2rem] bg-white p-6 shadow-xl ring-1 ring-line [&_h2]:mb-2 [&_h2]:mt-6 [&_h2]:text-lg [&_h2]:font-extrabold [&_h2]:text-brand [&_p]:leading-relaxed [&_p]:text-navy/80">
        {children}
      </article>
    </div>
  );
}
