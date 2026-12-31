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

const SECTIONS = [
  {
    title: "Compte",
    items: [
      {
        href: "/dashboard/profil/infos",
        label: "Informations personnelles",
        sub: "Téléphone, WhatsApp, activité, photo",
        tone: "bg-brand/10 text-brand",
        icon: icon(<><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>),
      },
      {
        href: "/dashboard/profil/securite",
        label: "Sécurité",
        sub: "Mot de passe et connexions",
        tone: "bg-rose/10 text-rose",
        icon: icon(<><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>),
      },
      {
        href: "/dashboard/profil/adresses",
        label: "Adresses de livraison",
        sub: "Tes villes et quartiers",
        tone: "bg-green/15 text-navy",
        icon: icon(<><path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></>),
      },
    ],
  },
  {
    title: "Préférences",
    items: [
      {
        href: "/dashboard/profil/notifications",
        label: "Notifications",
        sub: "Commandes, actualités, parrainage",
        tone: "bg-gold/25 text-orange",
        icon: icon(<><path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8" /><path d="M10 20a2 2 0 0 0 4 0" /></>),
      },
    ],
  },
  {
    title: "Aide",
    items: [
      {
        href: "/dashboard/profil/aide",
        label: "Aide et support",
        sub: "Questions fréquentes, WhatsApp",
        tone: "bg-sky/20 text-brand",
        icon: icon(<><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.5v.7M12 17h.01" /></>),
      },
    ],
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

  return (
    <div className="animate-fade-up flex flex-col gap-6">
      <section className="bg-hero relative overflow-hidden rounded-[2rem] p-6 text-white shadow-2xl shadow-rose/20">
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 animate-blob rounded-full bg-white/15 blur-3xl" />
        <div className="relative flex items-center gap-4">
          <Avatar url={profile.avatar_url} name={profile.username} />
          <div className="min-w-0">
            <p className="truncate text-xl font-extrabold">@{profile.username}</p>
            <p className="truncate text-sm text-white/80">{email}</p>
            {profile.country && (
              <p className="mt-1 text-xs font-semibold text-white/80">
                {flag(profile.country)} {countryName.of(profile.country)}
              </p>
            )}
          </div>
        </div>
        <button
          onClick={copyCode}
          className="relative mt-5 flex w-full items-center justify-between rounded-2xl bg-white/15 px-4 py-3 ring-1 ring-white/30 backdrop-blur transition active:scale-[0.98]"
        >
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-white/80">Code de parrainage</span>
          <span className="font-extrabold tracking-[0.2em]">{copied ? "Copié ✓" : profile.referral_code}</span>
        </button>
      </section>

      {SECTIONS.map((s) => (
        <div key={s.title}>
          <p className="mb-2 px-2 text-xs font-bold uppercase tracking-[0.2em] text-navy/45">{s.title}</p>
          <ul className="overflow-hidden rounded-3xl bg-white shadow-md ring-1 ring-line">
            {s.items.map((item, i) => (
              <li key={item.href} className={i > 0 ? "border-t border-line" : ""}>
                <a href={item.href} className="flex items-center gap-4 p-4 transition hover:bg-surface active:bg-surface">
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${item.tone}`}>{item.icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold">{item.label}</span>
                    <span className="block truncate text-xs text-navy/55">{item.sub}</span>
                  </span>
                  <span className="text-xl text-navy/30">›</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}

      <button onClick={logout} className="w-full rounded-2xl bg-rose/10 py-4 font-bold text-rose transition active:scale-[0.98]">
        Se déconnecter
      </button>
    </div>
  );
}
