"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Field, { inputClass } from "@/components/Field";
import { Banner, Card, SettingsShell } from "@/components/SettingsShell";
import { errorMessage } from "@/lib/errors";
import { supabase } from "@/lib/supabase";

const LABEL = ["Trop faible", "Faible", "Correct", "Bon", "Très solide"];
const COLOR = ["bg-rose", "bg-rose", "bg-gold", "bg-sky", "bg-green"];

function score(p: string) {
  let s = 0;
  if (p.length >= 8) s++;
  if (/[A-Za-z]/.test(p) && /\d/.test(p)) s++;
  if (p.length >= 12) s++;
  if (/[^A-Za-z0-9]/.test(p)) s++;
  return s;
}

export default function Securite() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [lastSignIn, setLastSignIn] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase?.auth.getUser().then(({ data }) => {
      setEmail(data.user?.email ?? "");
      setLastSignIn(data.user?.last_sign_in_at ?? null);
    });
  }, []);

  const changePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const errs: Record<string, string> = {};
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password))
      errs.password = "8 caractères minimum, avec des lettres et des chiffres";
    if (confirm !== password) errs.confirm = "Les mots de passe ne correspondent pas";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    setMsg(null);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return setMsg({ kind: "err", text: errorMessage(error) });
    setPassword("");
    setConfirm("");
    setMsg({ kind: "ok", text: "Mot de passe modifié" });
  };

  const signOutEverywhere = async () => {
    if (!supabase || !window.confirm("Te déconnecter de tous les appareils ?")) return;
    const { error } = await supabase.auth.signOut({ scope: "global" });
    if (error) return setMsg({ kind: "err", text: errorMessage(error) });
    router.replace("/connexion");
  };

  const s = score(password);

  return (
    <SettingsShell title="Sécurité" subtitle="Protège ton compte et tes commandes.">
      {msg && <Banner kind={msg.kind}>{msg.text}</Banner>}

      <Card>
        <p className="text-sm font-bold">Compte</p>
        <div className="mt-3 flex flex-col gap-2 text-sm">
          <div className="flex justify-between gap-4 rounded-2xl bg-surface p-4">
            <span className="text-navy/60">Email</span>
            <span className="truncate font-semibold">{email || "—"}</span>
          </div>
          <div className="flex justify-between gap-4 rounded-2xl bg-surface p-4">
            <span className="text-navy/60">Dernière connexion</span>
            <span className="font-semibold">{lastSignIn ? new Date(lastSignIn).toLocaleString("fr-FR") : "—"}</span>
          </div>
        </div>
      </Card>

      <Card>
        <p className="font-extrabold">Changer le mot de passe</p>
        <p className="mb-5 mt-1 text-xs text-navy/55">8 caractères minimum, avec des lettres et des chiffres.</p>
        <form onSubmit={changePassword} noValidate className="flex flex-col gap-5">
          <Field label="Nouveau mot de passe" error={errors.password}>
            <div className="relative">
              <input className={`${inputClass(errors.password)} pr-20`} type={show ? "text" : "password"} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-xl bg-surface px-3 py-1.5 text-xs font-bold text-brand">
                {show ? "Masquer" : "Afficher"}
              </button>
            </div>
            <div className="mt-2 flex gap-1.5">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className={`h-1.5 flex-1 rounded-full transition ${i < s ? COLOR[s] : "bg-line"}`} />
              ))}
            </div>
            {password && <p className="mt-1.5 text-xs text-navy/50">{LABEL[s]}</p>}
          </Field>
          <Field label="Confirmer" error={errors.confirm}>
            <input className={inputClass(errors.confirm)} type={show ? "text" : "password"} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </Field>
          <button disabled={busy} className="rounded-2xl bg-brand py-4 font-extrabold text-white shadow-lg shadow-brand/30 transition active:scale-[0.98] disabled:opacity-60">
            {busy ? "Enregistrement…" : "Mettre à jour"}
          </button>
        </form>
      </Card>

      <Card>
        <p className="font-extrabold">Connexions</p>
        <p className="mb-4 mt-1 text-sm text-navy/60">Déconnecte ton compte de tous les appareils, y compris celui-ci.</p>
        <button onClick={signOutEverywhere} className="w-full rounded-2xl bg-rose/10 py-4 font-bold text-rose transition active:scale-[0.98]">
          Déconnecter tous les appareils
        </button>
      </Card>
    </SettingsShell>
  );
}
