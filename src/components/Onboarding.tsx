"use client";

import { useState, type ReactNode, type TouchEvent } from "react";
import { AppLogo, AppName } from "@/components/AppName";
import { useAppSettings } from "@/lib/app-settings";
import type { OnboardingScreen } from "@/lib/onboarding";

const ILLUSTRATIONS: ReactNode[] = [
  // 1 : carte vidéo
  <div key="v" className="relative h-44 w-56">
    <div className="absolute inset-x-0 top-0 h-24 overflow-hidden rounded-t-3xl bg-gradient-to-br from-sky to-[#6d4aff]">
      <span className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow-lg">
        <span className="ml-1 h-0 w-0 border-y-[9px] border-l-[14px] border-y-transparent border-l-[#6d4aff]" />
      </span>
    </div>
    <div className="absolute inset-x-0 bottom-0 h-24 rounded-3xl bg-white p-4 shadow-2xl">
      <div className="h-3 w-4/5 rounded-full bg-slate-300" />
      <div className="mt-3 h-3 w-3/5 rounded-full bg-slate-200" />
    </div>
  </div>,
  // 2 : lignes avec prix
  <div key="l" className="flex w-64 flex-col gap-3">
    {[
      { c: "bg-sky", p: "15 000", t: "text-sky" },
      { c: "bg-[#8b5cf6]", p: "5 000", t: "text-[#8b5cf6]" },
      { c: "bg-green", p: "3 500", t: "text-green" },
    ].map((r) => (
      <div key={r.p} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-xl">
        <span className={`h-12 w-12 shrink-0 rounded-xl ${r.c}`} />
        <div className="flex-1 space-y-2">
          <div className="h-3 rounded-full bg-slate-700" />
          <div className="h-2.5 w-3/5 rounded-full bg-slate-300" />
        </div>
        <span className={`rounded-full bg-slate-100 px-3 py-1 text-sm font-extrabold ${r.t}`}>{r.p}</span>
      </div>
    ))}
  </div>,
  // 3 : cercles et badges
  <div key="c" className="relative h-48 w-56">
    {[0, 1, 2].map((i) => (
      <span
        key={i}
        className="absolute flex h-20 w-20 items-center justify-center rounded-full bg-white shadow-2xl ring-4 ring-white/20"
        style={{ left: `${i * 36}%`, top: i % 2 ? "40%" : "5%" }}
      >
        <span className={`h-10 w-10 rounded-full ${["bg-sky", "bg-[#8b5cf6]", "bg-gold"][i]}`} />
      </span>
    ))}
    <span className="absolute bottom-0 right-2 rounded-full bg-green px-4 py-2 text-sm font-extrabold text-navy shadow-xl">+ 30 %</span>
  </div>,
  // 4 : validation
  <div key="k" className="relative flex h-44 w-44 items-center justify-center">
    <div className="absolute inset-0 rounded-[2.5rem] bg-white shadow-2xl" />
    <span className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-green to-sky text-4xl font-black text-white shadow-lg">✓</span>
  </div>,
];

export default function Onboarding({ screens, onDone }: { screens: OnboardingScreen[]; onDone: () => void }) {
  const [index, setIndex] = useState(0);
  const [touchX, setTouchX] = useState<number | null>(null);
  const { download_url } = useAppSettings();
  const screen = screens[index];
  const last = index === screens.length - 1;

  const go = (step: number) => setIndex((i) => Math.min(Math.max(i + step, 0), screens.length - 1));
  const next = () => (last ? onDone() : go(1));

  const onTouchStart = (e: TouchEvent) => setTouchX(e.touches[0].clientX);
  const onTouchEnd = (e: TouchEvent) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (dx < -50) next();
    else if (dx > 50) go(-1);
    setTouchX(null);
  };

  const visual = screen.image_url ? (
    <img src={screen.image_url} alt="" className="h-56 w-56 rounded-[2rem] object-cover shadow-2xl" />
  ) : (
    ILLUSTRATIONS[(screen.position - 1) % ILLUSTRATIONS.length]
  );

  return (
    <div
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      className="fixed inset-0 z-50 flex flex-col overflow-hidden text-white"
      style={{ background: "linear-gradient(180deg, #0a4f7a 0%, #0d1b3d 45%, #0b0f22 100%)" }}
    >
      <div className="pointer-events-none absolute -bottom-32 -right-24 h-96 w-96 rounded-full bg-[#6d4aff]/30 blur-3xl" />
      <div className="pointer-events-none absolute -left-20 top-40 h-72 w-72 rounded-full bg-sky/20 blur-3xl" />

      <header className="relative flex items-center justify-between px-6 pt-6">
        <div className="flex items-center gap-3">
          <AppLogo />
          <AppName className="text-xl font-extrabold tracking-tight" dot />
        </div>
        <button onClick={onDone} className="rounded-full bg-white/10 px-5 py-2 text-sm font-semibold text-white/70 backdrop-blur">
          Passer
        </button>
      </header>

      <div className="relative flex flex-1 flex-col items-center justify-center px-8">
        <div key={index} className="animate-slide-in flex flex-col items-center text-center">
          <div className="relative flex h-64 w-64 items-center justify-center rounded-full bg-white/5 ring-1 ring-white/10">
            <div className="animate-float">{visual}</div>
          </div>
          <h2 className="mt-10 text-4xl font-black leading-[1.05] tracking-tight">{screen.title}</h2>
          <p className="mx-auto mt-4 max-w-xs text-base leading-relaxed text-white/70">{screen.body}</p>
        </div>
      </div>

      <div className="relative flex flex-col gap-6 px-6 pb-8">
        <div className="flex justify-center gap-2" aria-label={`Écran ${index + 1} sur ${screens.length}`}>
          {screens.map((s, i) => (
            <button
              key={s.id}
              onClick={() => setIndex(i)}
              aria-label={`Aller à l'écran ${i + 1}`}
              className={`h-2 rounded-full transition-all duration-300 ${i === index ? "w-6 bg-[#22d3ee]" : "w-2 bg-white/25"}`}
            />
          ))}
        </div>
        <button
          onClick={next}
          className="rounded-2xl bg-gradient-to-r from-sky via-brand to-[#6d4aff] py-4 text-lg font-extrabold shadow-xl shadow-brand/40 transition active:scale-[0.98]"
        >
          {screen.cta_label}
        </button>
        <div className="flex justify-center gap-6 text-sm text-white/50">
          <a href="/conditions">Conditions</a>
          <a href="/confidentialite">Confidentialité</a>
          {download_url && (
            <a href={download_url} target="_blank" rel="noopener noreferrer">
              Télécharger
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
