"use client";

import { useState, type ReactNode, type TouchEvent } from "react";
import type { OnboardingScreen } from "@/lib/onboarding";

const ICONS: ReactNode[] = [
  <svg key="globe" viewBox="0 0 64 64" className="h-24 w-24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
    <circle cx="32" cy="32" r="22" />
    <path d="M10 32h44M32 10c-8 8-8 36 0 44M32 10c8 8 8 36 0 44" />
  </svg>,
  <svg key="pin" viewBox="0 0 64 64" className="h-24 w-24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <path d="M32 56S50 40 50 26a18 18 0 0 0-36 0c0 14 18 30 18 30z" />
    <circle cx="32" cy="26" r="6" />
  </svg>,
  <svg key="wallet" viewBox="0 0 64 64" className="h-24 w-24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <rect x="8" y="18" width="48" height="34" rx="7" />
    <path d="M8 28h48M44 40h8M14 18l26-7" />
  </svg>,
  <svg key="box" viewBox="0 0 64 64" className="h-24 w-24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <path d="M8 20l24-10 24 10v24L32 54 8 44z" />
    <path d="M8 20l24 10 24-10M32 30v24" />
  </svg>,
];

export default function Onboarding({
  screens,
  onDone,
}: {
  screens: OnboardingScreen[];
  onDone: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [touchX, setTouchX] = useState<number | null>(null);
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
    <img src={screen.image_url} alt="" className="h-full w-full rounded-[2.2rem] object-cover" />
  ) : (
    <div className="text-brand">{ICONS[(screen.position - 1) % ICONS.length]}</div>
  );

  return (
    <div
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-sky-gradient text-white"
    >
      <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-white/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 -left-16 h-80 w-80 rounded-full bg-gold/30 blur-3xl" />

      <div className="relative flex items-center justify-between px-6 pt-6">
        <span className="text-sm font-extrabold tracking-[0.25em] opacity-90">MARKET</span>
        <button onClick={onDone} className="rounded-full bg-white/20 px-4 py-1.5 text-sm font-semibold backdrop-blur">
          Passer
        </button>
      </div>

      <div className="relative flex flex-1 flex-col items-center justify-center px-8 text-center">
        <div key={index} className="animate-slide-in flex flex-col items-center">
          <div className="animate-float mb-10 flex h-56 w-56 items-center justify-center rounded-[2.5rem] border-[3px] border-gold bg-white p-4 shadow-2xl shadow-navy/30">
            {visual}
          </div>
          <h2 className="text-3xl font-extrabold leading-tight tracking-tight">{screen.title}</h2>
          <p className="mx-auto mt-4 max-w-xs text-base leading-relaxed text-white/85">{screen.body}</p>
        </div>
      </div>

      <div className="relative flex flex-col gap-6 px-6 pb-8">
        <div className="flex justify-center gap-2" aria-label={`Écran ${index + 1} sur ${screens.length}`}>
          {screens.map((s, i) => (
            <button
              key={s.id}
              onClick={() => setIndex(i)}
              aria-label={`Aller à l'écran ${i + 1}`}
              className={`h-2 rounded-full transition-all duration-300 ${i === index ? "w-8 bg-gold" : "w-2 bg-white/50"}`}
            />
          ))}
        </div>
        <div className="flex gap-3">
          {index > 0 && (
            <button onClick={() => go(-1)} className="rounded-2xl bg-white/20 px-6 py-4 font-semibold backdrop-blur">
              Retour
            </button>
          )}
          <button
            onClick={next}
            className="flex-1 rounded-2xl bg-green py-4 text-lg font-extrabold text-navy shadow-xl shadow-navy/30 transition active:scale-[0.98]"
          >
            {screen.cta_label}
          </button>
        </div>
      </div>
    </div>
  );
}
