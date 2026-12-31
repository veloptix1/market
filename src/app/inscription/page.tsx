"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import AuthShell from "@/components/AuthShell";
import Field, { inputClass } from "@/components/Field";
import SearchSheet, { type Option } from "@/components/SearchSheet";
import { ACTIVITIES } from "@/lib/activities";
import { fetchCities, type City } from "@/lib/cities";
import { fetchCountries, flag, type Country } from "@/lib/countries";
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
  sameWhatsapp: boolean;
  whatsapp: string;
  city: string;
  neighborhood: string;
  referral: string;
  terms: boolean;
  website: string;
};

type Errors = Partial<Record<keyof Form | "form", string>>;

const EMPTY: Form = {
  username: "", country: "", phone: "", activity: "", password: "", confirm: "",
  email: "", sameWhatsapp: false, whatsapp: "", city: "", neighborhood: "",
  referral: "", terms: false, website: "",
};

const digits = (s: string) => s.replace(/\D/g, "");
const validPhone = (s: string) => /^\d{6,14}$/.test(s);

function passwordMissing(p: string): string[] {
  const out: string[] = [];
  if (p.length < 8) out.push("8 caractères minimum");
  if (!/[A-Za-z]/.test(p) || !/\d/.test(p)) out.push("des lettres et des chiffres");
  return out;
}

function passwordScore(p: string): number {
  let s = 0;
  if (p.length >= 8) s++;
  if (/[A-Za-z]/.test(p) && /\d/.test(p)) s++;
  if (p.length >= 12) s++;
  if (/[^A-Za-z0-9]/.test(p)) s++;
  return s;
}

const SCORE_LABEL = ["Trop faible", "Faible", "Correct", "Bon", "Très solide"];

function validateStep1(f: Form): Errors {
  const e: Errors = {};
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(f.username)) e.username = "3 à 20 caractères : lettres, chiffres ou _";
  if (!f.country) e.country = "Choisis ton pays";
  if (!validPhone(f.phone)) e.phone = "Entre un numéro de 6 à 14 chiffres";
  if (!f.activity) e.activity = "Choisis ton activité";
  const missing = passwordMissing(f.password);
  if (missing.length) e.password = `Il manque : ${missing.join(", ")}`;
  if (f.confirm !== f.password) e.confirm = "Les mots de passe ne correspondent pas";
  return e;
}

function validateStep2(f: Form): Errors {
  const e: Errors = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = "Adresse email invalide";
  const wa = f.sameWhatsapp ? f.phone : digits(f.whatsapp);
  if (!validPhone(wa)) e.whatsapp = "Entre un numéro WhatsApp de 6 à 14 chiffres";
  if (!f.city) e.city = "Choisis ta ville";
  if (f.neighborhood.trim().length < 2) e.neighborhood = "Indique ton quartier";
  if (f.referral && !/^[A-Z0-9]{6,12}$/.test(f.referral.trim())) e.referral = "Code invalide (6 à 12 lettres ou chiffres)";
  if (!f.terms) e.terms = "Tu dois accepter les conditions";
  return e;
}

function Stepper({ step }: { step: 1 | 2 }) {
  const items = ["Compte", "Coordonnées"];
  return (
    <div className="mt-7 flex items-center gap-3">
      {items.map((label, i) => {
        const n = i + 1;
        const active = step >= n;
        return (
          <div key={label} className="flex flex-1 items-center gap-2">
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${active ? "bg-white text-brand" : "bg-white/25 text-white"}`}>
              {n}
            </span>
            <span className={`text-sm font-semibold ${active ? "text-white" : "text-white/60"}`}>{label}</span>
            {i < items.length - 1 && <span className="mx-1 h-0.5 flex-1 rounded bg-white/30" />}
          </div>
        );
      })}
    </div>
  );
}

export default function Inscription() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [form, setForm] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [countries, setCountries] = useState<Country[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [fromLink, setFromLink] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    fetchCountries()
      .then(setCountries)
      .catch((e) => setErrors({ form: errorMessage(e) }));

    const fromUrl = new URLSearchParams(window.location.search).get("ref")?.trim().toUpperCase();
    const saved = localStorage.getItem("import-ref");
    const ref = fromUrl || saved || "";
    if (fromUrl) localStorage.setItem("import-ref", fromUrl);
    if (ref) {
      setForm((f) => ({ ...f, referral: ref }));
      setFromLink(Boolean(fromUrl));
    }
  }, []);

  useEffect(() => {
    if (!form.country) {
      setCities([]);
      return;
    }
    fetchCities(form.country)
      .then(setCities)
      .catch((e) => setErrors((prev) => ({ ...prev, form: errorMessage(e) })));
  }, [form.country]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined, form: undefined }));
  };

  const setCountry = (code: string) => {
    setForm((f) => ({ ...f, country: code, city: "" }));
    setErrors((e) => ({ ...e, country: undefined, city: undefined }));
  };

  const country = countries.find((c) => c.code === form.country);
  const dial = country?.dial_code ?? "";

  const countryOptions: Option[] = countries.map((c) => ({
    value: c.code,
    label: c.name,
    meta: c.dial_code,
    icon: flag(c.code),
  }));
  const cityOptions: Option[] = cities.map((c) => ({ value: c.name, label: c.name }));
  const activityOptions: Option[] = ACTIVITIES.map((a) => ({ value: a, label: a }));

  const score = passwordScore(form.password);
  const matches = form.confirm.length > 0 && form.confirm === form.password;

  const goStep2 = (e: FormEvent) => {
    e.preventDefault();
    const errs = validateStep1(form);
    setErrors(errs);
    if (Object.keys(errs).length === 0) {
      setStep(2);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (form.website) return setErrors({ form: "Inscription refusée" });
    const errs = validateStep2(form);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    if (!supabase) return setErrors({ form: "Supabase non configuré" });

    setBusy(true);
    try {
      const username = form.username.toLowerCase();
      const { data: free, error: freeErr } = await supabase.rpc("username_available", { u: username });
      if (freeErr) throw freeErr;
      if (!free) {
        setStep(1);
        setErrors({ username: "Ce nom d'utilisateur est déjà pris" });
        return;
      }

      const referral = form.referral.trim();
      if (referral) {
        const { data: valid, error: refErr } = await supabase.rpc("referral_valid", { c: referral });
        if (refErr) throw refErr;
        if (!valid) {
          setErrors({ referral: "Code de parrainage introuvable" });
          return;
        }
      }

      const phone = `${dial}${form.phone}`;
      const whatsapp = `${dial}${form.sameWhatsapp ? form.phone : digits(form.whatsapp)}`;
      const city = form.city;
      const neighborhood = form.neighborhood.trim();

      const { data, error: signErr } = await supabase.auth.signUp({
        email: form.email.trim(),
        password: form.password,
        options: {
          data: {
            username,
            country: form.country,
            phone,
            whatsapp,
            activity: form.activity,
            city,
            neighborhood,
            address: `${city}, ${neighborhood}`,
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
      setDone(true);
    } catch (err) {
      setErrors({ form: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <AuthShell title="Presque terminé" subtitle="Ton compte est créé.">
        <div className="text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-green text-3xl text-navy">✓</div>
          <p className="text-navy/70">Vérifie ta boîte mail pour confirmer ton adresse, puis connecte-toi.</p>
          <a href="/connexion" className="mt-6 inline-block w-full rounded-2xl bg-brand py-4 font-extrabold text-white">
            Aller à la connexion
          </a>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title={step === 1 ? "Créer ton compte" : "Dernière étape"}
      subtitle={step === 1 ? "Identité, pays et sécurité de ton compte." : "Tes coordonnées pour la livraison et le suivi."}
      progress={<Stepper step={step} />}
      footer={
        <>
          Déjà inscrit ?{" "}
          <a href="/connexion" className="font-bold text-brand">Se connecter</a>
        </>
      }
    >
      {errors.form && (
        <div className="mb-5 flex items-start gap-3 rounded-2xl bg-rose/10 p-4 text-sm font-semibold text-rose">
          <span>⚠</span>
          <span>{errors.form}</span>
        </div>
      )}

      {step === 1 ? (
        <form onSubmit={goStep2} noValidate className="flex flex-col gap-5">
          <Field label="Nom d'utilisateur" error={errors.username} hint="Lettres, chiffres ou _ (3 à 20 caractères)">
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-bold text-navy/40">@</span>
              <input
                className={`${inputClass(errors.username)} pl-9`}
                value={form.username}
                onChange={(e) => set("username", e.target.value.replace(/\s/g, ""))}
                autoComplete="username"
              />
            </div>
          </Field>

          <Field label="Pays" error={errors.country}>
            <SearchSheet
              title="Choisis ton pays"
              options={countryOptions}
              value={form.country}
              onChange={setCountry}
              placeholder="Choisir ton pays"
              emptyText="Aucun pays disponible"
              error={errors.country}
            />
          </Field>

          <Field label="Numéro de téléphone" error={errors.phone}>
            <div className="flex gap-2">
              <span className="flex min-w-20 items-center justify-center rounded-2xl border border-line bg-surface px-3 font-bold text-navy">
                {dial || "+"}
              </span>
              <input
                className={inputClass(errors.phone)}
                inputMode="tel"
                placeholder="Numéro"
                value={form.phone}
                onChange={(e) => set("phone", digits(e.target.value))}
              />
            </div>
          </Field>

          <Field label="Activité" error={errors.activity}>
            <SearchSheet
              title="Ton activité"
              options={activityOptions}
              value={form.activity}
              onChange={(v) => set("activity", v)}
              placeholder="Choisir ton activité"
              error={errors.activity}
            />
          </Field>

          <Field label="Mot de passe" error={errors.password}>
            <div className="relative">
              <input
                className={`${inputClass(errors.password)} pr-20`}
                type={showPassword ? "text" : "password"}
                value={form.password}
                onChange={(e) => set("password", e.target.value)}
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-xl bg-surface px-3 py-1.5 text-xs font-bold text-brand"
              >
                {showPassword ? "Masquer" : "Afficher"}
              </button>
            </div>
            <div className="mt-2 flex gap-1.5">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className={`h-1.5 flex-1 rounded-full transition ${i < score ? (score >= 3 ? "bg-green" : score === 2 ? "bg-gold" : "bg-rose") : "bg-line"}`} />
              ))}
            </div>
            <p className="mt-1.5 text-xs text-navy/50">
              {form.password ? SCORE_LABEL[score] : "8 caractères minimum, avec des lettres et des chiffres"}
            </p>
          </Field>

          <Field label="Confirmer le mot de passe" error={errors.confirm}>
            <div className="relative">
              <input
                className={`${inputClass(errors.confirm)} pr-12`}
                type={showPassword ? "text" : "password"}
                value={form.confirm}
                onChange={(e) => set("confirm", e.target.value)}
                autoComplete="new-password"
              />
              {matches && <span className="absolute right-4 top-1/2 -translate-y-1/2 font-bold text-green">✓</span>}
            </div>
          </Field>

          <button className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl bg-brand py-4 text-lg font-extrabold text-white shadow-lg shadow-brand/30 transition active:scale-[0.98]">
            Continuer <span>→</span>
          </button>
        </form>
      ) : (
        <form onSubmit={submit} noValidate className="flex flex-col gap-5">
          <input tabIndex={-1} aria-hidden="true" autoComplete="off" className="hidden" value={form.website} onChange={(e) => set("website", e.target.value)} />

          <Field label="Email" error={errors.email}>
            <input className={inputClass(errors.email)} type="email" autoComplete="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
          </Field>

          <Field label="Numéro WhatsApp" error={errors.whatsapp}>
            <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-navy/70">
              <input type="checkbox" className="h-4 w-4 accent-brand" checked={form.sameWhatsapp} onChange={(e) => set("sameWhatsapp", e.target.checked)} />
              Même numéro que mon téléphone
            </label>
            <div className="flex gap-2">
              <span className="flex min-w-20 items-center justify-center rounded-2xl border border-line bg-surface px-3 font-bold text-navy">
                {dial || "+"}
              </span>
              <input
                className={inputClass(errors.whatsapp)}
                inputMode="tel"
                value={form.sameWhatsapp ? form.phone : form.whatsapp}
                disabled={form.sameWhatsapp}
                onChange={(e) => set("whatsapp", digits(e.target.value))}
              />
            </div>
          </Field>

          <Field label="Ville" error={errors.city} hint={cities.length === 0 ? "Aucune ville disponible pour ce pays" : undefined}>
            <SearchSheet
              title="Ta ville"
              options={cityOptions}
              value={form.city}
              onChange={(v) => set("city", v)}
              placeholder={cities.length ? "Choisir ta ville" : "Aucune ville disponible"}
              emptyText="Aucune ville trouvée"
              disabled={cities.length === 0}
              error={errors.city}
            />
          </Field>

          <Field label="Quartier" error={errors.neighborhood} hint="Le quartier où tu reçois tes colis">
            <input
              className={inputClass(errors.neighborhood)}
              placeholder="ex : Bonapriso, Bastos…"
              value={form.neighborhood}
              onChange={(e) => set("neighborhood", e.target.value)}
            />
          </Field>

          <Field label="Code de parrainage" optional error={errors.referral} hint={fromLink ? "Détecté automatiquement depuis ton lien" : undefined}>
            <input
              className={`${inputClass(errors.referral)} font-bold uppercase tracking-[0.2em]`}
              placeholder="AB12CD34"
              value={form.referral}
              onChange={(e) => set("referral", e.target.value.toUpperCase())}
            />
          </Field>

          <div>
            <label className={`flex items-start gap-3 rounded-2xl p-4 text-sm ${errors.terms ? "bg-rose/10" : "bg-surface"}`}>
              <input type="checkbox" className="mt-0.5 h-4 w-4 accent-brand" checked={form.terms} onChange={(e) => set("terms", e.target.checked)} />
              <span>J'accepte les <a href="/conditions" className="font-bold text-brand underline">conditions d'utilisation</a> et la <a href="/confidentialite" className="font-bold text-brand underline">politique de confidentialité</a>.</span>
            </label>
            {errors.terms && <p className="mt-1.5 text-xs font-semibold text-rose">{errors.terms}</p>}
          </div>

          <div className="mt-2 flex gap-3">
            <button
              type="button"
              onClick={() => {
                setErrors({});
                setStep(1);
              }}
              className="rounded-2xl bg-surface px-6 py-4 font-bold text-navy"
            >
              Retour
            </button>
            <button
              disabled={busy}
              className="flex-1 rounded-2xl bg-green py-4 text-lg font-extrabold text-navy shadow-lg shadow-navy/20 transition active:scale-[0.98] disabled:opacity-60"
            >
              {busy ? "Création…" : "Valider mon inscription"}
            </button>
          </div>
        </form>
      )}
    </AuthShell>
  );
}
