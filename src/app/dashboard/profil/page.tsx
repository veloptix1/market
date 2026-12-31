"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/SettingsShell";
import { flag } from "@/lib/countries";
import { errorMessage } from "@/lib/errors";
import { countryName } from "@/lib/products";
import { fetchMyProfile, type Profile } from "@/lib/profile";
import { supabase } from "@/lib/supabase";

const icon = (d: ReactNode) => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {d}
  </svg>
);

const MENU = [
  {
    href: "/dashboard/profil/infos",
    label: "Modifier le profil",
    tone: "bg-brand/10 text-brand",
    icon: icon(<><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="m14 6 4 4" /></>),
  },
  {
    href: "/dashboard/profil/securite",
    label: "Mot de passe et sécurité",
    tone: "bg-rose/10 text-rose",
    icon: icon(<><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>),
  },
  {
    href: "/dashboard/profil/adresses",
    label: "Adresses de livraison",
    tone: "bg-green/15 text-navy",
    icon: icon(<><path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></>),
  },
  {
    href: "/dashboard/precommandes",
    label: "Mes précommandes",
    tone: "bg-gold/25 text-orange",
    icon: icon(<><path d="M5 8h14l-1 12H6z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>),
  },
  {
    href: "/dashboard/gains",
    label: "Mes gains et parrainage",
    tone: "bg-sky/20 text-brand",
    icon: icon(<><circle cx="12" cy="12" r="8" /><path d="M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1.2 0-2.2-.6-2.6-1.6M12 6v2m0 8v2" /></>),
  },
  {
    href: "/dashboard/profil/notifications",
    label: "Notifications",
    tone: "bg-brand/10 text-brand",
    icon: icon(<><path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8" /><path d="M10 20a2 2 0 0 0 4 0" /></>),
  },
  {
    href: "/dashboard/profil/aide",
    label: "Aide et support",
    tone: "bg-green/15 text-navy",
    icon: icon(<><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.5v.7M12 17h.01" /></>),
  },
];

export default function Profil() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchMyProfile()
      .then((r) => {
        setProfile(r.profile);
        setEmail(r.email);
      })
      .catch((e) => setError(errorMessage(e)));
  }, []);

  const copyCode = async () => {
    if (!profile) return;
    await navigator.clipboard.writeText(profile.referral_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const logout = async () => {
    await supabase?.auth.signOut();
    router.replace("/connexion");
  };

  if (error) return <p className="rounded-2xl bg-white p-5 text-rose shadow-sm">{error}</p>;
  if (!profile) return <p className="text-navy/60">Chargement…</p>;

  const year = new Date(profile.created_at).getFullYear();

  return (
    <div className="animate-fade-up flex flex-col gap-5 pb-4">
      <header className="flex items-center gap-4 pt-4">
        <a href="/dashboard" aria-label="Retour" className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-navy shadow-sm ring-1 ring-line">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="m15 6-6 6 6 6" />
          </svg>
        </a>
        <h1 className="text-2xl font-extrabold tracking-tight">Mon profil</h1>
      </header>

      <section className="overflow-visible rounded-[2rem] bg-white shadow-md ring-1 ring-line">
        <div className="bg-hero relative h-28 rounded-t-[2rem]">
          <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/15 blur-2xl" />
        </div>
        <div className="relative px-5 pb-5">
          <div className="-mt-12 flex items-end justify-between">
            <div className="rounded-full ring-4 ring-white">
              <Avatar url={profile.avatar_url} name={profile.username} size="h-24 w-24 text-3xl" />
            </div>
            <a href="/dashboard/profil/infos" className="mb-1 rounded-full bg-surface px-4 py-2 text-sm font-bold text-navy ring-1 ring-line transition active:scale-95">
              Modifier
            </a>
          </div>
          <p className="mt-3 text-2xl font-extrabold">@{profile.username}</p>
          <p className="truncate text-sm text-navy/55">{email}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button onClick={copyCode} className="rounded-full bg-gradient-to-r from-gold to-rose px-4 py-1.5 text-xs font-extrabold tracking-[0.15em] text-white shadow-md shadow-rose/25 transition active:scale-95">
              {copied ? "Code copié ✓" : `Parrain · ${profile.referral_code}`}
            </button>
            {profile.country && (
              <span className="rounded-full bg-surface px-4 py-1.5 text-xs font-bold text-navy">
                {flag(profile.country)} {countryName.of(profile.country)}
              </span>
            )}
            <span className="rounded-full bg-brand/10 px-4 py-1.5 text-xs font-bold text-brand">Membre depuis {year}</span>
          </div>
        </div>
      </section>

      <a href="/dashboard/gains" className="flex items-center justify-between rounded-3xl bg-gradient-to-r from-sky/15 via-white to-rose/15 p-5 shadow-sm ring-1 ring-line transition active:scale-[0.98]">
        <span>
          <span className="block font-extrabold">Gagne avec MARKET</span>
          <span className="mt-1 block text-sm text-navy/60">Partage tes produits et suis tes gains</span>
        </span>
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-xl text-brand shadow-sm">›</span>
      </a>

      <ul className="overflow-hidden rounded-3xl bg-white shadow-md ring-1 ring-line">
        {MENU.map((item, i) => (
          <li key={item.href} className={i > 0 ? "border-t border-line" : ""}>
            <a href={item.href} className="flex items-center gap-4 px-5 py-4 transition hover:bg-surface active:bg-surface">
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${item.tone}`}>{item.icon}</span>
              <span className="flex-1 font-bold">{item.label}</span>
              <span className="text-xl text-navy/30">›</span>
            </a>
          </li>
        ))}
      </ul>

      <button onClick={logout} className="w-full rounded-2xl bg-rose/10 py-4 font-bold text-rose transition active:scale-[0.98]">
        Se déconnecter
      </button>
    </div>
  );
}
