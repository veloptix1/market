import { supabase } from "@/lib/supabase";

export type NewsItem = {
  id: number;
  title: string;
  body: string;
  image_url: string | null;
  link_url: string | null;
  affiliate_link_id: number | null;
  affiliate_links: { url: string } | null;
  active: boolean;
  position: number;
  created_at: string;
};

export async function fetchNews(includeInactive = false): Promise<NewsItem[]> {
  if (!supabase) return [];
  let query = supabase
    .from("news")
    .select("*, affiliate_links(url)")
    .order("position")
    .order("created_at", { ascending: false });
  if (!includeInactive) query = query.eq("active", true);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as unknown as NewsItem[];
}
