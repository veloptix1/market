"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export type AppSettings = { app_name: string; app_logo_url: string; download_url: string };

const DEFAULTS: AppSettings = { app_name: "MARKET", app_logo_url: "", download_url: "" };

let cache: AppSettings | null = null;
let pending: Promise<AppSettings> | null = null;

export function fetchAppSettings(force = false): Promise<AppSettings> {
  if (cache && !force) return Promise.resolve(cache);
  if (!pending || force) {
    pending = (async () => {
      if (!supabase) return DEFAULTS;
      const { data, error } = await supabase.from("app_settings").select("key,value");
      if (error) return DEFAULTS;
      const map: AppSettings = { ...DEFAULTS };
      (data ?? []).forEach((r: { key: keyof AppSettings; value: string | null }) => {
        if (r.key in map) map[r.key] = r.value ?? "";
      });
      cache = map;
      return map;
    })();
  }
  return pending;
}

export function useAppSettings(): AppSettings {
  const [settings, setSettings] = useState<AppSettings>(cache ?? DEFAULTS);
  useEffect(() => {
    fetchAppSettings().then(setSettings);
  }, []);
  return settings;
}

export function useAppName(): string {
  return useAppSettings().app_name || DEFAULTS.app_name;
}
