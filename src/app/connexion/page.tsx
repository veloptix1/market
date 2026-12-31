"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import AuthShell from "@/components/AuthShell";
import Field, { inputClass } from "@/components/Field";
import { errorMessage } from "@/lib/errors";
import { supabase } from "@/lib/supabase";

export default function Connexion() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return setError("Supabase non configuré");
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) return setError(errorMessage(error));
    router.replace("/dashboard");
  };

  return (
    <AuthShell
      title="Bon retour"
      subtitle="Connecte-toi pour suivre tes commandes, tes filleuls et tes gains."
      footer={
        <>
          Pas encore de compte ?{" "}
          <a href="/inscription" className="font-bold text-brand">Créer un compte</a>
        </>
      }
    >
      <form onSubmit={submit} className="flex flex-col gap-5">
        {error && (
          <div className="flex items-start gap-3 rounded-2xl bg-rose/10 p-4 text-sm font-semibold text-rose">
            <span>⚠</span>
            <span>{error}</span>
          </div>
        )}

        <Field label="Email">
          <input
            className={inputClass()}
            type="email"
            autoComplete="email"
            placeholder="ton@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </Field>

        <Field label="Mot de passe">
          <div className="relative">
            <input
              className={`${inputClass()} pr-20`}
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-xl bg-surface px-3 py-1.5 text-xs font-bold text-brand"
            >
              {showPassword ? "Masquer" : "Afficher"}
            </button>
          </div>
        </Field>

        <button
          disabled={busy}
          className="mt-2 w-full rounded-2xl bg-brand py-4 text-lg font-extrabold text-white shadow-lg shadow-brand/30 transition active:scale-[0.98] disabled:opacity-60"
        >
          {busy ? "Connexion…" : "Se connecter"}
        </button>

        <a
          href="/inscription"
          className="w-full rounded-2xl border-2 border-brand/20 py-4 text-center font-bold text-brand transition hover:bg-brand/5"
        >
          Créer un compte
        </a>
      </form>
    </AuthShell>
  );
}
