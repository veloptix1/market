import { supabase } from "@/lib/supabase";

export type City = { name: string };

export async function fetchCities(country: string): Promise<City[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("cities")
    .select("name")
    .eq("country", country)
    .eq("active", true)
    .order("name");
  if (error) throw error;
  return (data ?? []) as City[];
}
