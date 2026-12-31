import { supabase } from "@/lib/supabase";

export type Spec = { label: string; value: string };
export type Kind = "physique" | "formation" | "en_ligne" | "service";
export type DeliveryZone = { country: string; city: string; details: string };

export type Product = {
  id: number;
  name: string;
  description: string | null;
  image_url: string | null;
  photos: string[] | null;
  kind: Kind;
  origin: string;
  price_fcfa: number;
  promo_price_fcfa: number | null;
  lead_days: number;
  stock: number | null;
  specs: Spec[] | null;
  delivery: DeliveryZone[] | null;
  category_id: number | null;
  owner_id: string | null;
  featured: boolean;
};

export type Category = { id: number; name: string };

export const KIND_LABEL: Record<Kind, string> = {
  physique: "Produit physique",
  formation: "Formation",
  en_ligne: "Produit en ligne",
  service: "Service",
};

const COLUMNS =
  "id,name,description,image_url,photos,kind,origin,price_fcfa,promo_price_fcfa,lead_days,stock,specs,delivery,category_id,owner_id,featured";

export const money = (n: number) => `${Math.round(n).toLocaleString("fr-FR")} FCFA`;
export const countryName = new Intl.DisplayNames(["fr"], { type: "region" });

export const finalPrice = (p: Product) => p.promo_price_fcfa ?? p.price_fcfa;
export const discountPct = (p: Product) =>
  p.promo_price_fcfa ? Math.round((1 - p.promo_price_fcfa / p.price_fcfa) * 100) : 0;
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

export async function fetchFeatured(): Promise<Product[]> {
  if (!supabase) throw new Error("Supabase non configuré");
  const { data, error } = await supabase
    .from("products")
    .select(COLUMNS)
    .eq("active", true)
    .eq("featured", true)
    .order("created_at", { ascending: false })
    .limit(10);
  if (error) throw error;
  if (data && data.length) return data as unknown as Product[];
  const { data: latest, error: e2 } = await supabase
    .from("products")
    .select(COLUMNS)
    .eq("active", true)
    .order("created_at", { ascending: false })
    .limit(6);
  if (e2) throw e2;
  return (latest ?? []) as unknown as Product[];
}
