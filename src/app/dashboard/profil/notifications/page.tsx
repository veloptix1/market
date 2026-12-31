"use client";

import { useEffect, useState } from "react";
import { Banner, Card, SettingsShell } from "@/components/SettingsShell";
import { errorMessage } from "@/lib/errors";
import { fetchMyProfile, notifPrefs, type NotifPrefs, type Profile } from "@/lib/profile";
import { supabase } from "@/lib/supabase";

const ITEMS: { key: keyof NotifPrefs; label: string; sub: string }[] = [
  { key: "orders", label: "Commandes", sub: "Changements de statut et rappels de paiement" },
  { key: "news", label: "Actualités", sub: "Nouveautés et nouveaux pays ouverts" },
  { key: "referrals", label: "Parrainage", sub: "Quand un filleul s'inscrit ou commande" },
  { key: "promotions", label: "Promotions", sub: "Réductions et offres spéciales" },
];

export default function Notifications() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [userId, setUserId] = useState("");
  const [prefs, setPrefs] = useState<NotifPrefs | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    fetchMyProfile()
      .then((r) => {
        setProfile(r.profile);
        setUserId(r.userId);
        setPrefs(notifPrefs(r.profile));
      })
      .catch((e) => setMsg({ kind: "err", text: errorMessage(e) }));
  }, []);

  const toggle = async (key: keyof NotifPrefs) => {
    if (!supabase || !profile || !prefs) return;
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    const settings = { ...(profile.settings ?? {}), notifications: next };
    const { error } = await supabase.from("profiles").update({ settings }).eq("user_id", userId);
    if (error) {
      setPrefs(prefs);
      return setMsg({ kind: "err", text: errorMessage(error) });
    }
    setProfile({ ...profile, settings });
    setMsg({ kind: "ok", text: "Préférence enregistrée" });
  };

  return (
    <SettingsShell title="Notifications" subtitle="Choisis ce que tu veux recevoir. Les changements sont enregistrés immédiatement.">
      {msg && <Banner kind={msg.kind}>{msg.text}</Banner>}
      <Card className="p-0">
        <ul className="divide-y divide-line">
          {prefs &&
            ITEMS.map((item) => (
              <li key={item.key} className="flex items-center justify-between gap-4 p-5">
                <div>
                  <p className="font-bold">{item.label}</p>
                  <p className="text-xs text-navy/55">{item.sub}</p>
                </div>
                <button
                  onClick={() => toggle(item.key)}
                  role="switch"
                  aria-checked={prefs[item.key]}
                  aria-label={item.label}
                  className={`relative h-7 w-12 shrink-0 rounded-full transition ${prefs[item.key] ? "bg-green" : "bg-line"}`}
                >
                  <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition ${prefs[item.key] ? "left-[22px]" : "left-0.5"}`} />
                </button>
              </li>
            ))}
        </ul>
      </Card>
    </SettingsShell>
  );
}
