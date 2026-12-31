import { supabase } from "@/lib/supabase";

// Numéro WhatsApp du support, avec indicatif et sans le +
export const SUPPORT_WHATSAPP = "237600000000";

export type NotifPrefs = { orders: boolean; news: boolean; referrals: boolean; promotions: boolean };

export const DEFAULT_NOTIFS: NotifPrefs = { orders: true, news: true, referrals: true, promotions: false };

export type Profile = {
  user_id: string;
  username: string;
  country: string | null;
  phone: string;
  whatsapp: string;
  activity: string;
  city: string | null;
  neighborhood: string | null;
  address: string;
  referral_code: string;
  avatar_url: string | null;
  settings: { notifications?: Partial<NotifPrefs> } | null;
  created_at: string;
};

export type Address = {
  id: number;
  label: string;
  country: string;
  city: string;
  neighborhood: string;
  details: string | null;
  is_default: boolean;
};

export async function fetchMyProfile(): Promise<{ profile: Profile; userId: string; email: string; lastSignIn: string | null }> {
  if (!supabase) throw new Error("Supabase non configuré");
  const { data: u, error: uErr } = await supabase.auth.getUser();
  if (uErr) throw uErr;
  if (!u.user) throw new Error("Connecte-toi pour voir ton profil");
  const { data, error } = await supabase.from("profiles").select("*").eq("user_id", u.user.id).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("Profil introuvable");
  return {
    profile: data as Profile,
    userId: u.user.id,
    email: u.user.email ?? "",
    lastSignIn: u.user.last_sign_in_at ?? null,
  };
}

export function notifPrefs(p: Profile): NotifPrefs {
  return { ...DEFAULT_NOTIFS, ...(p.settings?.notifications ?? {}) };
}

export async function fetchAddresses(): Promise<Address[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("addresses")
    .select("id,label,country,city,neighborhood,details,is_default")
    .order("is_default", { ascending: false })
    .order("id");
  if (error) throw error;
  return (data ?? []) as Address[];
}
