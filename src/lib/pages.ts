import { supabase } from "@/lib/supabase";

export type PageInfo = { key: string; label: string; path: string; active: boolean };

const KEYS: Record<string, string> = {
  "/": "accueil",
  "/inscription": "inscription",
  "/connexion": "connexion",
  "/dashboard": "catalogue",
  "/dashboard/publier": "publier",
  "/dashboard/precommandes": "precommandes",
  "/dashboard/profil": "profil",
  "/dashboard/gains": "gains",
};

export function pageKeyForPath(path: string): string | null {
  const clean = path.length > 1 ? path.replace(/\/$/, "") : path;
  return KEYS[clean] ?? null;
}

export async function fetchPages(): Promise<PageInfo[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from("app_pages").select("key,label,path,active").order("path");
  if (error) throw error;
  return (data ?? []) as PageInfo[];
}

export async function fetchPageStatus(): Promise<Record<string, boolean>> {
  const pages = await fetchPages();
  return Object.fromEntries(pages.map((p) => [p.key, p.active]));
}
