"use client";

import { useEffect, useState, type FormEvent } from "react";
import { fetchOnboarding, type OnboardingScreen } from "@/lib/onboarding";
import { supabase } from "@/lib/supabase";

export default function Admin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const [screens, setScreens] = useState<OnboardingScreen[]>([]);
  const [msg, setMsg] = useState("");

  const load = async () => {
    if (!supabase) return;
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
    if (error) setMsg(error.message);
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
    setMsg(error ? error.message : `Écran ${s.position} enregistré`);
  };

  if (isAdmin === null) return <main className="p-4">Chargement…</main>;

  if (!isAdmin) {
    return (
      <main className="mx-auto max-w-sm p-4">
        <h1 className="mb-4 text-2xl font-extrabold">Administration</h1>
        <form onSubmit={signIn} className="flex flex-col gap-3">
          <input className="rounded border p-3" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input className="rounded border p-3" type="password" placeholder="Mot de passe" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button className="rounded bg-neutral-900 p-3 font-semibold text-white">Se connecter</button>
        </form>
        {signedIn && <p className="mt-4 text-red-600">Ce compte n'est pas administrateur.</p>}
        {msg && <p className="mt-4 text-red-600">{msg}</p>}
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl p-4">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-extrabold">Onboarding</h1>
        <button onClick={signOut} className="text-sm opacity-60">Se déconnecter</button>
      </div>
      {msg && <p className="mb-4 text-sm">{msg}</p>}

      <div className="flex flex-col gap-6">
        {screens.map((s, i) => (
          <section key={s.id} className="rounded-xl border p-4">
            <h2 className="mb-3 font-semibold">Écran {s.position}</h2>
            <div className="flex flex-col gap-2">
              <input className="rounded border p-2" placeholder="Titre" value={s.title} onChange={(e) => update(i, { title: e.target.value })} />
              <textarea className="rounded border p-2" rows={3} placeholder="Texte" value={s.body} onChange={(e) => update(i, { body: e.target.value })} />
              <input className="rounded border p-2" placeholder="URL de l'image (optionnel)" value={s.image_url ?? ""} onChange={(e) => update(i, { image_url: e.target.value })} />
              <input className="rounded border p-2" placeholder="Texte du bouton" value={s.cta_label} onChange={(e) => update(i, { cta_label: e.target.value })} />
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={s.active} onChange={(e) => update(i, { active: e.target.checked })} />
                Afficher cet écran
              </label>
              <button onClick={() => save(s)} className="self-start rounded bg-neutral-900 px-4 py-2 font-semibold text-white">
                Enregistrer
              </button>
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
