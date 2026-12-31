"use client";

import { useEffect } from "react";
import { usePlatform } from "@/lib/platform";

// Bouton retour Android : revient en arrière dans l'application, et quitte seulement à la première page
export default function BackHandler() {
  const platform = usePlatform();

  useEffect(() => {
    if (platform !== "native") return;
    let remove: (() => void) | undefined;
    let cancelled = false;
    (async () => {
      const { App } = await import("@capacitor/app");
      const handle = await App.addListener("backButton", () => {
        if (window.history.length > 1) window.history.back();
        else App.exitApp();
      });
      if (cancelled) handle.remove();
      else remove = () => handle.remove();
    })();
    return () => {
      cancelled = true;
      remove?.();
    };
  }, [platform]);

  return null;
}
