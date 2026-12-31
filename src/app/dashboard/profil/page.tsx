"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { flag } from "@/lib/countries";
import { errorMessage } from "@/lib/errors";
import { countryName } from "@/lib/products";
import { supabase } from "@/lib/supabase";

type Profile = {
  username: string;
  country: string | null;
  phone: string;
  whatsapp: string;
  activity: string;
  address: string;
  referral_code: string;
  created_at: string;
};

export default function Profil() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        if (!supabase) throw new Error("Supabase non configuré");
        const { data: user } = await supabase.auth.getUser();
        setEmail(user.user?.email ?? "");
        const { data, error } = await supabase.from("profiles").select("*").maybeSingle();
        if (error) throw error;
        setProfile(data as Profile | null);
      } catch (e) {
        setError(errorMessage(e));
      }
    })();
  }, []);

  const logout = async () => {
    await supabase?.auth.signOut();
    router.replace("/connexion");
  };

  const rows = profile
    ? [
        ["Nom d'utilisateur", profile.username],
        ["Email", email],
        ["Pays", profile.country ? `${flag(profile.country)} ${countryName.of(profile.country)}` : "—"],
        ["Téléphone", profile.phone],
        ["WhatsApp", profile.whatsapp],
        ["Activité", profile.activity],
        ["Ville ou quartier", profile.address],
        ["Membre depuis", new Date(profile.created_at).toLocaleDateString("fr-FR")],
      ]
    : [];

  return (
    <>
      <h1 className="mb-5 text-2xl font-extrabold">Mon profil</h1>
      {error && <p className="mb-4 rounded-2xl bg-white p-4 text-sm text-rose shadow-sm">{error}</p>}

      {profile && (
        <div className="rounded-3xl bg-white shadow-md ring-1 ring-line">
          <div className="flex items-center gap-4 rounded-t-3xl bg-sky-gradient p-5 text-white">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-xl font-extrabold text-brand">
              {profile.username.charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="text-lg font-extrabold">{profile.username}</p>
              <p className="text-sm text-white/80">{email}</p>
            </div>
          </div>
          <dl className="divide-y divide-line">
            {rows.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 px-5 py-3.5 text-sm">
                <dt className="text-navy/60">{k}</dt>
                <dd className="text-right font-semibold">{v}</dd>
              </div>
            ))}
            <div className="flex justify-between gap-4 px-5 py-3.5 text-sm">
              <dt className="text-navy/60">Code de parrainage</dt>
              <dd className="font-extrabold tracking-widest text-brand">{profile.referral_code}</dd>
            </div>
          </dl>
        </div>
      )}

      <button onClick={logout} className="mt-6 w-full rounded-2xl bg-rose/10 py-4 font-bold text-rose">
        Se déconnecter
      </button>
    </>
  );
}
