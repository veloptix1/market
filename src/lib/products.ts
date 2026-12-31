import { supabase } from "@/lib/supabase";

export type Product = {
  id: number;
  name: string;
  description: string | null;
  image_url: string | null;
  origin: string;
  price_usd: number;
  lead_days: number;
  category_id: number | null;
  product_categories: { name: string } | null;
};

export type Category = { id: number; name: string };

export const usd = (n: number) => n.toLocaleString("fr-FR", { style: "currency", currency: "USD" });
export const countryName = new Intl.DisplayNames(["fr"], { type: "region" });

export const STATUS_STEPS = ["Acompte attendu", "Acompte reçu", "Acheté", "Expédié", "En douane", "Livré"];
export const STATUS_KEYS = ["awaiting_deposit", "deposit_paid", "purchased", "shipped", "customs", "delivered"];

export async function fetchCatalog(): Promise<Product[]> {
  if (!supabase) throw new Error("Supabase non configuré");
  const { data, error } = await supabase
    .from("products")
    .select("id,name,description,image_url,origin,price_usd,lead_days,category_id,product_categories(name)")
    .eq("active", true)
    .order("id");
  if (error) throw error;
  return (data ?? []) as unknown as Product[];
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
