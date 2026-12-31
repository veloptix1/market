"use client";

import { useEffect, useState } from "react";

export type Platform = "unknown" | "web" | "native";

// Détecte si la page tourne dans l'application (Capacitor) ou dans le navigateur
export function usePlatform(): Platform {
  const [platform, setPlatform] = useState<Platform>("unknown");
  useEffect(() => {
    const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
    setPlatform(cap?.isNativePlatform?.() ? "native" : "web");
  }, []);
  return platform;
}

// Retour dans l'historique de l'application
export function goBack(fallback = "/") {
  if (window.history.length > 1) window.history.back();
  else window.location.href = fallback;
}
