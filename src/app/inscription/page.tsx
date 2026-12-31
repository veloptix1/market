"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import CountrySelect from "@/components/CountrySelect";
import { ACTIVITIES } from "@/lib/activities";
import { fetchCountries, type Country } from "@/lib/countries";
import { errorMessage } from "@/lib/errors";
import { supabase } from "@/lib/supabase";

type Form = {
  username: string;
  country: string;
  phone: string;
  activity: string;
  password: string;
  confirm: string;
  email: string;
  whatsapp: string;
  address: string;
  referral: string;
  terms: boolean;
  website: string;
};

const EMPTY: Form = {
  username: "", country: "", phone: "", activity: "", password: "", confirm: "",
  email: "", whatsapp: "", address: "", referral: "", terms: false, website: "",
};

const input =
  "w-full rounded-2xl border border-line bg-white px-4 py-3.5 outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/15";
const digits = (s: string) => s.replace(/\D/g, "");
const validPhone = (s: string) => /^\d{6,14}$/.test(digits(s));

function passwordProblems(p: string): string[] {
  const out: string[] = [];
  if (p.length < 8) out.push("au moins 8 caractères");
  if (!/[A-Za-z]/.test(p) || !/\d/.test(p)) out.push("des lettres et des chiffres");
  return out;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <span className="mb-1.5 block text-sm font-semibold text-navy">{label}</span>
      {children}
    </div>
  );
}

export default function Inscription() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [form, setForm] = useState<Form>(EMPTY);
  const [countries, setCountries] = useState<Country[]>([]);
  const [fromLink, setFromLink] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<"confirm" | "ok" | null>(null);

  useEffect(() => {
    fetchCountries().then(setCountries).catch((e) => setError(errorMessage(e)));
    const fromUrl = new URLSearchParams(window.location.search).get("ref")?.trim().toUpperCase();
    const saved = localStorage.getItem("import-ref");
    const ref = fromUrl || saved || "";
    if (fromUrl) localStorage.setItem("import-ref", fromUrl);
    if (ref) {
      setForm((f) => ({ ...f, referral: ref }));
      setFromLink(Boolean(fromUrl));
    }
  }, []);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));
  const dial = countries.find((c) => c.code === form.country)?.dial_code ?? "";

  const checkStep1 = (): string | null => {
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(form.username)) return "Nom d'utilisateur : 3 à 20 caractères (lettres, chiffres, _)";
    if (!form.country) return "Choisis ton pays";
    if (!validPhone(form.phone)) return "Numéro de téléphone invalide";
    if (!form.activity) return "Choisis ton activité";
    const pw = passwordProblems(form.password);
    if (pw.length) return `Mot de passe : ${pw.join(", ")}`;
    if (form.password !== form.confirm) return "Les mots de passe ne correspondent pas";
    return null;
  };

  const checkStep2 = (): string | null => {
    if (form.website) return "Inscription refusée";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return "Email invalide";
    if (!validPhone(form.whatsapp)) return "Numéro WhatsApp invalide";
    if (form.address.trim().length < 3) return "Indique ta ville ou ton quartier";
    if (form.referral && !/^[A-Z0-9]{6,12}$/.test(form.referral.trim())) return "Code de parrainage invalide";
    if (!form.terms) return "Accepte les conditions pour continuer";
    return null;
  };

  const next = (e: FormEvent) => {
    e.preventDefault();
    const err = checkStep1();
    setError(err);
    if (!err) setStep(2);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const err = checkStep2();
    setError(err);
    if (err) return;
    if (!supabase) return setError("Supabase non configuré");

    setBusy(true);
    try {
      const username = form.username.toLowerCase();
      const { data: free, error: freeErr } = await supabase.rpc("username_available", { u: username });
      if (freeErr) throw freeErr;
      if (!free) {
        setStep(1);
        throw new Error("Ce nom d'utilisateur est déjà pris");
      }

      const referral = form.referral.trim();
      if (referral) {
        const { data: valid, error: refErr } = await supabase.rpc("referral_valid", { c: referral });
        if (refErr) throw refErr;
        if (!valid) throw new Error("Code de parrainage introuvable");
      }

      const { data, error: signErr } = await supabase.auth.signUp({
        email: form.email.trim(),
        password: form.password,
        options: {
          data: {
            username,
            country: form.country,
            phone: `${dial}${digits(form.phone)}`,
            whatsapp: `${dial}${digits(form.whatsapp)}`,
            activity: form.activity,
            address: form.address.trim(),
            referred_by: referral || null,
          },
        },
      });
      if (signErr) throw signErr;

      localStorage.removeItem("import-ref");
      if (data.session) {
        router.push("/dashboard");
        return;
      }
      setDone("confirm");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center p-6 text-center">
        <div className="rounded-3xl bg-white p-8 shadow-xl ring-1 ring-line">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-green text-3xl text-navy">✓</div>
          <h1 className="text-2xl font-extrabold">Compte créé</h1>
          <p className="mt-3 text-navy/70">
            {done === "confirm"
              ? "Vérifie ta boîte mail pour confirmer ton compte, puis connecte-toi."
              : "Bienvenue sur Import ! Ton compte est prêt."}
          </p>
          <a href="/" className="mt-6 inline-block rounded-2xl bg-brand px-6 py-3 font-bold text-white">
            Retour à l'accueil
          </a>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-dvh max-w-md px-5 py-8">
      <div className="mb-6">
        <div className="flex gap-2">
          <span className={`h-1.5 flex-1 rounded-full ${step >= 1 ? "bg-brand" : "bg-line"}`} />
          <span className={`h-1.5 flex-1 rounded-full ${step >= 2 ? "bg-brand" : "bg-line"}`} />
        </div>
        <p className="mt-3 text-sm font-semibold text-navy/60">Étape {step} sur 2</p>
      </div>

      <div className="rounded-3xl bg-white p-6 shadow-xl ring-1 ring-line">
        <h1 className="text-2xl font-extrabold text-navy">{step === 1 ? "Créer mon compte" : "Finaliser l'inscription"}</h1>
        <p className="mt-1 text-sm text-navy/60">
          {step === 1 ? "Quelques informations pour commencer." : "Tes coordonnées pour recevoir tes commandes."}
        </p>

        {step === 1 ? (
          <form onSubmit={next} className="mt-6 flex flex-col gap-4">
            <Field label="Nom d'utilisateur">
              <input className={input} placeholder="ex : abdou_shop" value={form.username} onChange={(e) => set("username", e.target.value)} required />
            </Field>

            <Field label="Pays">
              <CountrySelect countries={countries} value={form.country} onChange={(c) => set("country", c)} />
            </Field>

            <Field label="Numéro de téléphone">
              <div className="flex gap-2">
                <span className="flex min-w-20 items-center justify-center rounded-2xl border border-line bg-white px-3 font-semibold">
                  {dial || "+"}
                </span>
                <input
                  className={input}
                  inputMode="tel"
                  placeholder="Numéro"
                  value={form.phone}
                  onChange={(e) => set("phone", digits(e.target.value))}
                  required
                />
              </div>
            </Field>

            <Field label="Activité">
              <select className={input} value={form.activity} onChange={(e) => set("activity", e.target.value)} required>
                <option value="">Choisir…</option>
                {ACTIVITIES.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </Field>

            <Field label="Mot de passe">
              <div className="relative">
                <input
                  className={`${input} pr-20`}
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={(e) => set("password", e.target.value)}
                  autoComplete="new-password"
                  required
                />
                <button type="button" onClick={() => setShowPassword((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-brand">
                  {showPassword ? "Masquer" : "Voir"}
                </button>
              </div>
              <p className="mt-1.5 text-xs text-navy/50">8 caractères minimum, avec des lettres et des chiffres.</p>
            </Field>

            <Field label="Confirmer le mot de passe">
              <input className={input} type={showPassword ? "text" : "password"} value={form.confirm} onChange={(e) => set("confirm", e.target.value)} autoComplete="new-password" required />
            </Field>

            {error && <p className="rounded-2xl bg-rose/10 p-3 text-sm font-medium text-rose">{error}</p>}

            <button className="mt-2 rounded-2xl bg-brand py-4 text-lg font-extrabold text-white shadow-lg shadow-brand/30 transition active:scale-[0.98]">
              Suivant
            </button>
          </form>
        ) : (
          <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
            <input tabIndex={-1} aria-hidden="true" autoComplete="off" className="hidden" value={form.website} onChange={(e) => set("website", e.target.value)} />

            <Field label="Email">
              <input className={input} type="email" autoComplete="email" value={form.email} onChange={(e) => set("email", e.target.value)} required />
            </Field>

            <Field label="Numéro WhatsApp">
              <div className="flex gap-2">
                <span className="flex min-w-20 items-center justify-center rounded-2xl border border-line bg-white px-3 font-semibold">
                  {dial || "+"}
                </span>
                <input className={input} inputMode="tel" placeholder="Numéro WhatsApp" value={form.whatsapp} onChange={(e) => set("whatsapp", digits(e.target.value))} required />
              </div>
            </Field>

            <Field label="Ville ou quartier">
              <input className={input} placeholder="ex : Douala, Bonapriso" value={form.address} onChange={(e) => set("address", e.target.value)} required />
            </Field>

            <Field label="Code de parrainage (facultatif)">
              <input
                className={`${input} font-semibold uppercase tracking-widest`}
                placeholder="AB12CD34"
                value={form.referral}
                onChange={(e) => set("referral", e.target.value.toUpperCase())}
              />
              {fromLink && <p className="mt-1.5 text-xs font-semibold text-green">Code détecté automatiquement depuis ton lien</p>}
            </Field>

            <label className="flex items-start gap-3 rounded-2xl bg-surface p-4 text-sm">
              <input type="checkbox" className="mt-0.5 h-4 w-4 accent-brand" checked={form.terms} onChange={(e) => set("terms", e.target.checked)} />
              <span>J'accepte les conditions d'utilisation et la politique de confidentialité.</span>
            </label>

            {error && <p className="rounded-2xl bg-rose/10 p-3 text-sm font-medium text-rose">{error}</p>}

            <div className="mt-2 flex gap-3">
              <button type="button" onClick={() => { setError(null); setStep(1); }} className="rounded-2xl bg-surface px-6 py-4 font-semibold text-navy">
                Retour
              </button>
              <button disabled={busy} className="flex-1 rounded-2xl bg-green py-4 text-lg font-extrabold text-navy shadow-lg shadow-navy/20 transition active:scale-[0.98] disabled:opacity-60">
                {busy ? "Création…" : "Valider mon inscription"}
              </button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
