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
  show_in_catalog: boolean;
  category_id: number | null;
  promo_label: string | null;
  promo_ends_at: string | null;
  catalog_position: number;
};

export const promoActive = (l: AffiliateLink) =>
  Boolean(l.promo_label) && (!l.promo_ends_at || new Date(l.promo_ends_at) > new Date());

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

export async function fetchCatalogPartners(): Promise<AffiliateLink[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("affiliate_links")
    .select("*")
    .eq("active", true)
    .eq("show_in_catalog", true)
    .order("catalog_position")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as AffiliateLink[];
}

export async function trackClick(linkId: number): Promise<void> {
  if (!supabase) return;
  await supabase.from("affiliate_clicks").insert({ link_id: linkId });
}
