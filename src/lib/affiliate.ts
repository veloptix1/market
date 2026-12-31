import { supabase } from "@/lib/supabase";

export type AffiliateLink = {
  id: number;
  platform: string;
  title: string;
  description: string | null;
  image_url: string | null;
  price_label: string | null;
  url: string;
  active: boolean;
  position: number;
  created_at: string;
};

export async function fetchAffiliateLinks(): Promise<AffiliateLink[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("affiliate_links")
    .select("*")
    .eq("active", true)
    .order("position")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as AffiliateLink[];
}

export async function trackClick(linkId: number): Promise<void> {
  if (!supabase) return;
  await supabase.from("affiliate_clicks").insert({ link_id: linkId });
}
