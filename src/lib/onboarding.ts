import { supabase } from "@/lib/supabase";

export type OnboardingScreen = {
  id: number;
  position: number;
  title: string;
  body: string;
  image_url: string | null;
  cta_label: string;
  active: boolean;
  updated_at: string;
};

export async function fetchOnboarding(includeInactive = false): Promise<OnboardingScreen[]> {
  if (!supabase) return [];
  let query = supabase.from("onboarding_screens").select("*").order("position");
  if (!includeInactive) query = query.eq("active", true);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as OnboardingScreen[];
}

export function onboardingVersion(screens: OnboardingScreen[]): string {
  return String(Math.max(0, ...screens.map((s) => Date.parse(s.updated_at))));
}
