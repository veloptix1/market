"use client";

import { useEffect, useState } from "react";
import Field, { inputClass } from "@/components/Field";
import SearchSheet, { type Option } from "@/components/SearchSheet";
import { Banner, Card, SettingsShell } from "@/components/SettingsShell";
import { fetchCities, type City } from "@/lib/cities";
import { flag, fetchCountries, type Country } from "@/lib/countries";
import { errorMessage } from "@/lib/errors";
import { countryName } from "@/lib/products";
import { fetchAddresses, type Address } from "@/lib/profile";
import { supabase } from "@/lib/supabase";

type Draft = { id: number | null; label: string; country: string; city: string; neighborhood: string; details: string; is_default: boolean };
const EMPTY: Draft = { id: null, label: "", country: "", city: "", neighborhood: "", details: "", is_default: false };

export default function Adresses() {
  const [list, setList] = useState<Address[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => setList(await fetchAddresses());

  useEffect(() => {
    load().catch((e) => setMsg({ kind: "err", text: errorMessage(e) }));
    fetchCountries().then(setCountries).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!draft?.country) return setCities([]);
    fetchCities(draft.country).then(setCities).catch(() => setCities([]));
  }, [draft?.country]);

  const countryOptions: Option[] = countries.map((c) => ({ value: c.code, label: c.name, meta: c.dial_code, icon: flag(c.code) }));
  const cityOptions: Option[] = cities.map((c) => ({ value: c.name, label: c.name }));

  const startNew = () => {
    setErrors({});
    setDraft({ ...EMPTY, is_default: list.length === 0 });
  };

  const startEdit = (a: Address) => {
    setErrors({});
    setDraft({ id: a.id, label: a.label, country: a.country, city: a.city, neighborhood: a.neighborhood, details: a.details ?? "", is_default: a.is_default });
  };

  const save = async () => {
    if (!supabase || !draft) return;
    const errs: Record<string, string> = {};
    if (draft.label.trim().length < 2) errs.label = "Donne un nom à cette adresse (ex : Maison)";
    if (!draft.country) errs.country = "Choisis un pays";
    if (!draft.city) errs.city = "Choisis une ville";
    if (draft.neighborhood.trim().length < 2) errs.neighborhood = "Indique ton quartier";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    setMsg(null);
    const row = {
      label: draft.label.trim(),
      country: draft.country,
      city: draft.city,
      neighborhood: draft.neighborhood.trim(),
      details: draft.details.trim() || null,
      is_default: draft.is_default,
    };
    let error = null;
    if (draft.is_default) {
      ({ error } = await supabase.from("addresses").update({ is_default: false }).neq("id", draft.id ?? 0));
    }
    if (!error) {
      ({ error } = draft.id
        ? await supabase.from("addresses").update(row).eq("id", draft.id)
        : await supabase.from("addresses").insert(row));
    }
    setBusy(false);
    if (error) return setMsg({ kind: "err", text: errorMessage(error) });
    setDraft(null);
    setMsg({ kind: "ok", text: "Adresse enregistrée" });
    await load();
  };

  const remove = async (a: Address) => {
    if (!supabase || !window.confirm(`Supprimer l'adresse « ${a.label} » ?`)) return;
    const { error } = await supabase.from("addresses").delete().eq("id", a.id);
    if (error) return setMsg({ kind: "err", text: errorMessage(error) });
    setMsg({ kind: "ok", text: "Adresse supprimée" });
    await load();
  };

  const makeDefault = async (a: Address) => {
    if (!supabase) return;
    await supabase.from("addresses").update({ is_default: false }).neq("id", a.id);
    const { error } = await supabase.from("addresses").update({ is_default: true }).eq("id", a.id);
    if (error) return setMsg({ kind: "err", text: errorMessage(error) });
    await load();
  };

  return (
    <SettingsShell title="Adresses de livraison" subtitle="Ajoute les endroits où tu peux recevoir tes commandes.">
      {msg && <Banner kind={msg.kind}>{msg.text}</Banner>}

      {list.map((a) => (
        <Card key={a.id}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="flex items-center gap-2 font-extrabold">
                {a.label}
                {a.is_default && <span className="rounded-full bg-green/20 px-2 py-0.5 text-[10px] font-bold text-navy">Par défaut</span>}
              </p>
              <p className="mt-1 text-sm text-navy/70">
                {flag(a.country)} {countryName.of(a.country)} · {a.city}, {a.neighborhood}
              </p>
              {a.details && <p className="mt-1 text-xs text-navy/50">{a.details}</p>}
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2 text-sm font-bold">
            <button onClick={() => startEdit(a)} className="rounded-xl bg-brand/10 px-3 py-2 text-brand">Modifier</button>
            {!a.is_default && <button onClick={() => makeDefault(a)} className="rounded-xl bg-surface px-3 py-2 text-navy">Définir par défaut</button>}
            <button onClick={() => remove(a)} className="rounded-xl bg-rose/10 px-3 py-2 text-rose">Supprimer</button>
          </div>
        </Card>
      ))}

      {list.length === 0 && !draft && (
        <Card className="text-center">
          <p className="text-navy/60">Aucune adresse enregistrée.</p>
        </Card>
      )}

      {draft ? (
        <Card>
          <p className="mb-5 font-extrabold">{draft.id ? "Modifier l'adresse" : "Nouvelle adresse"}</p>
          <div className="flex flex-col gap-5">
            <Field label="Nom" error={errors.label} hint="ex : Maison, Bureau, Chez maman">
              <input className={inputClass(errors.label)} value={draft.label} onChange={(e) => setDraft({ ...draft, label: e.target.value })} />
            </Field>
            <Field label="Pays" error={errors.country}>
              <SearchSheet title="Pays" options={countryOptions} value={draft.country} onChange={(v) => setDraft({ ...draft, country: v, city: "" })} placeholder="Choisir un pays" error={errors.country} />
            </Field>
            <Field label="Ville" error={errors.city}>
              <SearchSheet title="Ville" options={cityOptions} value={draft.city} onChange={(v) => setDraft({ ...draft, city: v })} placeholder={draft.country ? "Choisir une ville" : "Choisis d'abord un pays"} disabled={!draft.country} error={errors.city} />
            </Field>
            <Field label="Quartier" error={errors.neighborhood}>
              <input className={inputClass(errors.neighborhood)} value={draft.neighborhood} onChange={(e) => setDraft({ ...draft, neighborhood: e.target.value })} />
            </Field>
            <Field label="Précisions" optional hint="Repère, point de livraison…">
              <textarea rows={2} className={inputClass()} value={draft.details} onChange={(e) => setDraft({ ...draft, details: e.target.value })} />
            </Field>
            <label className="flex items-center gap-3 text-sm font-semibold">
              <input type="checkbox" className="h-4 w-4 accent-brand" checked={draft.is_default} onChange={(e) => setDraft({ ...draft, is_default: e.target.checked })} />
              Utiliser comme adresse par défaut
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => setDraft(null)} className="rounded-2xl bg-surface py-4 font-bold text-navy">Annuler</button>
              <button onClick={save} disabled={busy} className="rounded-2xl bg-green py-4 font-extrabold text-navy disabled:opacity-60">
                {busy ? "Enregistrement…" : "Enregistrer"}
              </button>
            </div>
          </div>
        </Card>
      ) : (
        <button onClick={startNew} className="rounded-2xl border-2 border-dashed border-brand/30 py-4 font-bold text-brand transition hover:bg-brand/5">
          + Ajouter une adresse
        </button>
      )}
    </SettingsShell>
  );
}
