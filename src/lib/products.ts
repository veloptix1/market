import { supabase } from "@/lib/supabase";

export type Spec = { label: string; value: string };

export type Product = {
  id: number;
  name: string;
  description: string | null;
  image_url: string | null;
  photos: string[] | null;
  origin: string;
  price_usd: number;
  promo_price_usd: number | null;
  lead_days: number;
  stock: number | null;
  specs: Spec[] | null;
  category_id: number | null;
  owner_id: string | null;
};

export type Category = { id: number; name: string };

const COLUMNS =
  "id,name,description,image_url,photos,origin,price_usd,promo_price_usd,lead_days,stock,specs,category_id,owner_id";

export const usd = (n: number) => n.toLocaleString("fr-FR", { style: "currency", currency: "USD" });
export const countryName = new Intl.DisplayNames(["fr"], { type: "region" });

export const finalPrice = (p: Product) => p.promo_price_usd ?? p.price_usd;
export const discountPct = (p: Product) =>
  p.promo_price_usd ? Math.round((1 - p.promo_price_usd / p.price_usd) * 100) : 0;
export const photosOf = (p: Product): string[] =>
  p.photos && p.photos.length ? p.photos : p.image_url ? [p.image_url] : [];

export const STATUS_STEPS = ["Acompte attendu", "Acompte reçu", "Acheté", "Expédié", "En douane", "Livré"];
export const STATUS_KEYS = ["awaiting_deposit", "deposit_paid", "purchased", "shipped", "customs", "delivered"];

export async function fetchCatalog(): Promise<Product[]> {
  if (!supabase) throw new Error("Supabase non configuré");
  const { data, error } = await supabase
    .from("products")
    .select(COLUMNS)
    .eq("active", true)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as Product[];
}

export async function fetchProduct(id: number): Promise<Product | null> {
  if (!supabase) throw new Error("Supabase non configuré");
  const { data, error } = await supabase.from("products").select(COLUMNS).eq("id", id).maybeSingle();
  if (error) throw error;
  return (data as unknown as Product | null) ?? null;
}

export async function fetchCategories(): Promise<Category[]> {
  if (!supabase) throw new Error("Supabase non configuré");
  const { data, error } = await supabase
    .from("product_categories")
    .select("id,name")
    .eq("active", true)
    .order("name");
  if (error) throw error;
  return (data ?? []) as Category[];
}
