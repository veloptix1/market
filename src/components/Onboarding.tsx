"use client";

import { useState } from "react";
import type { OnboardingScreen } from "@/lib/onboarding";

export default function Onboarding({
  screens,
  onDone,
}: {
  screens: OnboardingScreen[];
  onDone: () => void;
}) {
  const [index, setIndex] = useState(0);
  const screen = screens[index];
  const last = index === screens.length - 1;
  const next = () => (last ? onDone() : setIndex((i) => i + 1));

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-gradient-to-br from-brand to-brand-dark text-white">
      <div className="flex justify-end p-5">
        <button onClick={onDone} className="rounded-full bg-white/15 px-4 py-1.5 text-sm font-medium">
          Passer
        </button>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-8 text-center">
        {screen.image_url ? (
          <img src={screen.image_url} alt="" className="max-h-64 w-full object-contain" />
        ) : (
          <div className="flex h-24 w-24 items-center justify-center rounded-3xl bg-orange text-3xl font-extrabold text-white">
            {screen.position}
          </div>
        )}
        <h2 className="text-3xl font-extrabold tracking-tight">{screen.title}</h2>
        <p className="max-w-sm text-lg text-white/80">{screen.body}</p>
      </div>

      <div className="flex flex-col gap-6 p-8">
        <div className="flex justify-center gap-2" aria-label={`Écran ${index + 1} sur ${screens.length}`}>
          {screens.map((s, i) => (
            <span
              key={s.id}
              className={`h-2 rounded-full transition-all ${i === index ? "w-7 bg-white" : "w-2 bg-white/40"}`}
            />
          ))}
        </div>
        <button onClick={next} className="rounded-2xl bg-green py-4 text-lg font-bold text-navy shadow-lg">
          {screen.cta_label}
        </button>
      </div>
    </div>
  );
}
