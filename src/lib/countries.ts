import { supabase } from "@/lib/supabase";

export type Country = { code: string; name: string; dial_code: string; active: boolean };

export const flag = (code: string) =>
  String.fromCodePoint(...[...code.toUpperCase()].map((c) => 127397 + c.charCodeAt(0)));

export async function fetchCountries(): Promise<Country[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("countries")
    .select("code,name,dial_code,active")
    .eq("active", true)
    .order("name");
  if (error) throw error;
  return (data ?? []) as Country[];
}
