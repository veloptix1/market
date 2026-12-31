"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { errorMessage } from "@/lib/errors";
import { supabase } from "@/lib/supabase";

const input =
  "w-full rounded-2xl border border-line bg-white px-4 py-3.5 outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/15";

export default function Connexion() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-8">
      <div className="rounded-3xl bg-white p-6 shadow-xl ring-1 ring-line">
        <h1 className="text-2xl font-extrabold">Se connecter</h1>
        <p className="mt-1 text-sm text-navy/60">Content de te revoir sur Import.</p>

        <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
          <input className={input} type="email" placeholder="Email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input className={input} type="password" placeholder="Mot de passe" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          {error && <p className="rounded-2xl bg-rose/10 p-3 text-sm font-medium text-rose">{error}</p>}
          <button disabled={busy} className="rounded-2xl bg-brand py-4 text-lg font-extrabold text-white shadow-lg shadow-brand/30 disabled:opacity-60">
            {busy ? "Connexion…" : "Se connecter"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-navy/60">
          Pas encore de compte ? <a href="/inscription" className="font-bold text-brand">Créer un compte</a>
        </p>
      </div>
    </main>
  );
}
