"use client";

import { useEffect } from "react";
import { useAppName, useAppSettings } from "@/lib/app-settings";

export function AppName({ className, dot = false }: { className?: string; dot?: boolean }) {
  const name = useAppName();
  return (
    <span className={className}>
      {name}
      {dot && <span className="text-rose">.</span>}
    </span>
  );
}

export function AppLogo({ className = "h-10 w-10" }: { className?: string }) {
  const { app_name, app_logo_url } = useAppSettings();
  if (app_logo_url) return <img src={app_logo_url} alt="" className={`${className} rounded-2xl object-cover`} />;
  return (
    <span className={`${className} flex items-center justify-center rounded-2xl bg-gradient-to-br from-sky to-brand text-lg font-black text-white shadow-lg shadow-brand/40`}>
      {(app_name || "M").charAt(0).toUpperCase()}
    </span>
  );
}

// Met le nom de l'application dans l'onglet du navigateur
export function AppTitle() {
  const name = useAppName();
  useEffect(() => {
    document.title = name;
  }, [name]);
  return null;
}
