"use client";

import { useEffect, useState, type FormEvent } from "react";
import { errorMessage } from "@/lib/errors";
import { fetchOnboarding, type OnboardingScreen } from "@/lib/onboarding";
import { supabase } from "@/lib/supabase";

const field = "w-full rounded-xl border border-line bg-white p-3 outline-none focus:border-brand";
const button = "rounded-xl bg-brand px-5 py-3 font-semibold text-white disabled:opacity-50";

export default function Admin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const [screens, setScreens] = useState<OnboardingScreen[]>([]);
  const [msg, setMsg] = useState("");

  const load = async () => {
    if (!supabase) {
      setMsg("Supabase non configuré");
      setIsAdmin(false);
      return;
    }
    const {
      data: { user },
    } = await supabase.auth.getUser();
    setSignedIn(!!user);
    if (!user) {
      setIsAdmin(false);
      return;
    }
    const { data } = await supabase.from("admins").select("user_id").eq("user_id", user.id).maybeSingle();
    setIsAdmin(!!data);
    if (data) setScreens(await fetchOnboarding(true));
  };

  useEffect(() => {
    load();
  }, []);

  const signIn = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setMsg(errorMessage(error));
    else {
      setMsg("");
      await load();
    }
  };

  const signOut = async () => {
    await supabase?.auth.signOut();
    setScreens([]);
    await load();
  };

  const update = (index: number, patch: Partial<OnboardingScreen>) =>
    setScreens((list) => list.map((s, i) => (i === index ? { ...s, ...patch } : s)));

  const save = async (s: OnboardingScreen) => {
    if (!supabase) return;
    const { error } = await supabase
      .from("onboarding_screens")
      .update({
        title: s.title,
        body: s.body,
        image_url: s.image_url || null,
        cta_label: s.cta_label,
        active: s.active,
        updated_at: new Date().toISOString(),
      })
      .eq("id", s.id);
    setMsg(error ? errorMessage(error) : `Écran ${s.position} enregistré`);
  };

  if (isAdmin === null) return <main className="p-6 text-navy/60">Chargement…</main>;

  if (!isAdmin) {
    return (
      <main className="mx-auto max-w-sm p-6">
        <h1 className="mb-6 text-2xl font-extrabold text-brand">Administration</h1>
        <form onSubmit={signIn} className="flex flex-col gap-3">
          <input className={field} type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input className={field} type="password" placeholder="Mot de passe" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button className={button}>Se connecter</button>
        </form>
        {signedIn && <p className="mt-4 text-red-600">Ce compte n'est pas administrateur.</p>}
        {msg && <p className="mt-4 text-red-600">{msg}</p>}
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl p-4">
      <header className="mb-6 flex items-center justify-between rounded-2xl bg-brand p-5 text-white">
        <h1 className="text-xl font-extrabold">Onboarding</h1>
        <button onClick={signOut} className="rounded-full bg-white/15 px-4 py-1.5 text-sm">
          Se déconnecter
        </button>
      </header>
      {msg && <p className="mb-4 rounded-xl bg-green/15 p-3 text-sm font-medium text-navy">{msg}</p>}

      <div className="flex flex-col gap-5">
        {screens.map((s, i) => (
          <section key={s.id} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-line">
            <h2 className="mb-4 font-bold text-brand">Écran {s.position}</h2>
            <div className="flex flex-col gap-3">
              <input className={field} placeholder="Titre" value={s.title} onChange={(e) => update(i, { title: e.target.value })} />
              <textarea className={field} rows={3} placeholder="Texte" value={s.body} onChange={(e) => update(i, { body: e.target.value })} />
              <input className={field} placeholder="URL de l'image (optionnel)" value={s.image_url ?? ""} onChange={(e) => update(i, { image_url: e.target.value })} />
              <input className={field} placeholder="Texte du bouton" value={s.cta_label} onChange={(e) => update(i, { cta_label: e.target.value })} />
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="accent-brand" checked={s.active} onChange={(e) => update(i, { active: e.target.checked })} />
                Afficher cet écran
              </label>
              <button onClick={() => save(s)} className={`${button} self-start`}>
                Enregistrer
              </button>
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
