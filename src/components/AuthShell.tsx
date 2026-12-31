"use client";

import type { ReactNode } from "react";
import { AppName } from "@/components/AppName";
import { goBack, usePlatform } from "@/lib/platform";

const BackIcon = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="m15 6-6 6 6 6" /></svg>
);

export default function AuthShell({
  title,
  subtitle,
  progress,
  footer,
  children,
}: {
  title: string;
  subtitle?: string;
  progress?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const native = usePlatform() === "native";

  if (native) {
    return (
      <div className="-mx-4 min-h-dvh bg-surface pb-10">
        <div className="bg-hero relative overflow-hidden rounded-b-[2.5rem] px-5 pb-10 pt-[calc(env(safe-area-inset-top)+0.75rem)] text-white">
          <div className="flex items-center justify-between">
            <button onClick={() => goBack("/")} aria-label="Retour" className="flex h-11 w-11 items-center justify-center rounded-full bg-white/20 backdrop-blur">
              <BackIcon />
            </button>
            <AppName className="text-sm font-extrabold tracking-[0.3em]" />
            <span className="h-11 w-11" />
          </div>
          <h1 className="mt-6 text-3xl font-black leading-tight tracking-tight">{title}</h1>
          {subtitle && <p className="mt-2 text-white/85">{subtitle}</p>}
          {progress}
        </div>
        <main className="mx-auto mt-5 max-w-md px-4">
          <div className="rounded-[1.75rem] bg-white p-5 shadow-xl ring-1 ring-line">{children}</div>
          {footer && <div className="mt-5 text-center text-sm text-navy/70">{footer}</div>}
          <p className="mt-6 text-center text-xs text-navy/45">
            <a href="/conditions" className="font-semibold text-brand">Conditions</a> ·{" "}
            <a href="/confidentialite" className="font-semibold text-brand">Confidentialité</a>
          </p>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-surface pb-10">
      <div className="bg-hero relative overflow-hidden rounded-b-[2.5rem] px-5 pb-24 pt-5 text-white shadow-2xl shadow-brand/20">
        <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 animate-blob rounded-full bg-white/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-10 h-48 w-48 animate-blob rounded-full bg-gold/20 blur-3xl [animation-delay:2s]" />
        <div className="relative mx-auto max-w-md animate-fade-up">
          <div className="flex items-center justify-between">
            <a href="/" aria-label="Accueil" className="flex h-11 w-11 items-center justify-center rounded-full bg-white/20 backdrop-blur"><BackIcon /></a>
            <AppName className="text-lg font-extrabold tracking-[0.3em]" />
            <span className="h-11 w-11" />
          </div>
          <h1 className="mt-8 text-3xl font-extrabold leading-tight tracking-tight">{title}</h1>
          {subtitle && <p className="mt-2 text-white/85">{subtitle}</p>}
          {progress}
        </div>
      </div>
      <main className="relative z-10 mx-auto -mt-16 max-w-md px-5">
        <div className="animate-fade-up rounded-[2rem] bg-white p-6 shadow-2xl shadow-navy/15 ring-1 ring-line">{children}</div>
        {footer && <div className="mt-6 text-center text-sm text-navy/70">{footer}</div>}
        <p className="mt-8 text-center text-xs text-navy/45">
          <a href="/conditions" className="font-semibold text-brand">Conditions</a> ·{" "}
          <a href="/confidentialite" className="font-semibold text-brand">Confidentialité</a>
        </p>
      </main>
    </div>
  );
}
