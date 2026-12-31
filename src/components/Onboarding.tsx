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
    <div className="fixed inset-0 z-50 flex flex-col bg-white text-neutral-900 dark:bg-neutral-950 dark:text-neutral-50">
      <div className="flex justify-end p-4">
        <button onClick={onDone} className="text-sm opacity-60">
          Passer
        </button>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-8 text-center">
        {screen.image_url && (
          <img src={screen.image_url} alt="" className="max-h-64 w-full object-contain" />
        )}
        <h2 className="text-3xl font-extrabold">{screen.title}</h2>
        <p className="max-w-sm text-lg opacity-70">{screen.body}</p>
      </div>

      <div className="flex flex-col gap-6 p-8">
        <div className="flex justify-center gap-2" aria-label={`Écran ${index + 1} sur ${screens.length}`}>
          {screens.map((s, i) => (
            <span
              key={s.id}
              className={`h-2 rounded-full transition-all ${
                i === index ? "w-6 bg-current" : "w-2 bg-current opacity-30"
              }`}
            />
          ))}
        </div>
        <button
          onClick={next}
          className="rounded-xl bg-neutral-900 py-4 font-semibold text-white dark:bg-white dark:text-neutral-900"
        >
          {screen.cta_label}
        </button>
      </div>
    </div>
  );
}
