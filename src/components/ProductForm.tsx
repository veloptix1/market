"use client";

import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import Field, { inputClass } from "@/components/Field";
import SearchSheet, { type Option } from "@/components/SearchSheet";
import { fetchCities, type City } from "@/lib/cities";
import { flag, type Country } from "@/lib/countries";
import { errorMessage } from "@/lib/errors";
import {
  countryName,
  fetchCategories,
  KIND_LABEL,
  photosOf,
  type Category,
  type DeliveryZone,
  type Kind,
  type Product,
  type Spec,
} from "@/lib/products";
import { supabase } from "@/lib/supabase";

const MAX_PHOTOS = 6;
const MAX_SIZE = 5 * 1024 * 1024;
const MAX_SPECS = 12;
const OTHER_CITY = "__other__";

const KINDS: { value: Kind; hint: string; icon: string }[] = [
  { value: "physique", hint: "Expédié et livré dans une ville", icon: "📦" },
  { value: "formation", hint: "Cours, certificat, accès à une plateforme", icon: "🎓" },
  { value: "en_ligne", hint: "Fichier, licence, logiciel, accès digital", icon: "💻" },
  { value: "service", hint: "Prestation sur place ou à distance", icon: "🛠" },
];

const needsCity = (k: Kind) => k === "physique" || k === "service";
const needsStock = (k: Kind) => k === "physique";
const needsDelay = (k: Kind) => k === "physique" || k === "service";

const DETAILS_HINT: Record<Kind, string> = {
  physique: "ex : livraison à domicile en 7 jours, frais de 10 000 FCFA, paiement à la livraison",
  formation: "ex : accès à vie à la plateforme, certificat de fin inclus",
  en_ligne: "ex : téléchargement immédiat après paiement, licence personnelle",
  service: "ex : intervention sur rendez-vous, déplacement inclus dans la ville",
};

type Form = {
  kind: Kind;
  name: string;
  categoryId: string;
  origin: string;
  price: string;
  promo: string;
  leadDays: string;
  stock: string;
  description: string;
};

type ZoneDraft = { country: string; city: string; custom: string; details: string };
type Errors = Partial<Record<keyof Form | "photos" | "specs" | "zones" | "form", string>>;

const EMPTY: Form = {
  kind: "physique", name: "", categoryId: "", origin: "", price: "", promo: "",
  leadDays: "", stock: "", description: "",
};
const EMPTY_ZONE: ZoneDraft = { country: "", city: "", custom: "", details: "" };
const EMPTY_SPEC: Spec = { label: "", value: "" };

const num = (s: string) => Number(s);
const isAmount = (s: string) => /^\d+$/.test(s) && Number(s) > 0;

function toForm(p?: Product): Form {
  if (!p) return EMPTY;
  return {
    kind: p.kind,
    name: p.name,
    categoryId: p.category_id ? String(p.category_id) : "",
    origin: p.origin,
    price: String(p.price_fcfa),
    promo: p.promo_price_fcfa ? String(p.promo_price_fcfa) : "",
    leadDays: String(p.lead_days),
    stock: p.stock ? String(p.stock) : "",
    description: p.description ?? "",
  };
}

function validate(f: Form, photoCount: number, files: File[], specs: Spec[], zones: DeliveryZone[]): Errors {
  const e: Errors = {};
  if (photoCount === 0) e.photos = "Ajoute au moins une photo";
  else if (files.some((x) => !x.type.startsWith("image/") || x.size > MAX_SIZE))
    e.photos = "Chaque photo doit être une image de 5 Mo maximum";
  if (f.name.trim().length < 3) e.name = "Nom : 3 caractères minimum";
  if (!f.categoryId) e.categoryId = "Choisis une catégorie";
  if (!f.origin) e.origin = "Choisis le pays d'origine";
  if (!isAmount(f.price)) e.price = "Entre un prix d'achat en FCFA";
  if (f.promo && (!isAmount(f.promo) || num(f.promo) >= num(f.price)))
    e.promo = "Le prix de réduction doit être inférieur au prix d'achat";
  if (needsDelay(f.kind)) {
    const d = Number(f.leadDays);
    if (!Number.isInteger(d) || d < 1 || d > 365) e.leadDays = "Entre un délai entre 1 et 365 jours";
  }
  if (needsStock(f.kind)) {
    const s = Number(f.stock);
    if (!Number.isInteger(s) || s < 1) e.stock = "Entre la quantité disponible";
  }
  if (f.description.trim().length < 20) e.description = "Décris le produit en 20 caractères minimum";
  if (zones.length === 0) e.zones = "Ajoute au moins un pays de livraison";
  const filled = specs.filter((s) => s.label.trim() || s.value.trim());
  if (filled.some((s) => !s.label.trim() || !s.value.trim()))
    e.specs = "Chaque caractéristique doit avoir un nom et une valeur";
  return e;
}

function Section({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl bg-white p-5 shadow-md ring-1 ring-line">
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-sm font-extrabold text-white">{n}</span>
        <h2 className="font-extrabold">{title}</h2>
      </div>
      <div className="flex flex-col gap-5">{children}</div>
    </section>
  );
}

export default function ProductForm({ product }: { product?: Product }) {
  const editing = Boolean(product);
  const [form, setForm] = useState<Form>(toForm(product));
  const [kept, setKept] = useState<string[]>(product ? photosOf(product) : []);
  const [files, setFiles] = useState<File[]>([]);
  const [specs, setSpecs] = useState<Spec[]>(product?.specs?.length ? product.specs : [{ ...EMPTY_SPEC }]);
  const [zones, setZones] = useState<DeliveryZone[]>(product?.delivery ?? []);
  const [zoneDraft, setZoneDraft] = useState<ZoneDraft>(EMPTY_ZONE);
  const [zoneCities, setZoneCities] = useState<City[]>([]);
  const [zoneError, setZoneError] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [origins, setOrigins] = useState<Country[]>([]);
  const [deliveryCountries, setDeliveryCountries] = useState<Country[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<number | null>(null);

  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  const kind = form.kind;

  useEffect(() => {
    (async () => {
      try {
        setCategories(await fetchCategories());
        if (supabase) {
          const { data: o } = await supabase.from("countries").select("code,name,dial_code,active").eq("active", true).eq("buy_open", true).order("name");
          setOrigins((o ?? []) as Country[]);
          const { data: d } = await supabase.from("countries").select("code,name,dial_code,active").eq("active", true).eq("ship_open", true).order("name");
          setDeliveryCountries((d ?? []) as Country[]);
          const { data: u } = await supabase.auth.getUser();
          setUserId(u.user?.id ?? null);
        }
      } catch (e) {
        setErrors({ form: errorMessage(e) });
      }
    })();
  }, []);

  useEffect(() => {
    if (!zoneDraft.country || !needsCity(kind)) {
      setZoneCities([]);
      return;
    }
    fetchCities(zoneDraft.country)
      .then(setZoneCities)
      .catch((e) => setZoneError(errorMessage(e)));
  }, [zoneDraft.country, kind]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined, form: undefined }));
  };

  const categoryOptions: Option[] = categories.map((c) => ({ value: String(c.id), label: c.name }));
  const originOptions: Option[] = origins.map((c) => ({ value: c.code, label: c.name, meta: c.dial_code, icon: flag(c.code) }));
  const countryOptions: Option[] = deliveryCountries.map((c) => ({ value: c.code, label: c.name, meta: c.dial_code, icon: flag(c.code) }));
  const cityOptions: Option[] = [
    ...zoneCities.map((c) => ({ value: c.name, label: c.name })),
    { value: OTHER_CITY, label: "Autre ville (saisir)" },
  ];

  const onFiles = (list: FileList | null) => {
    if (!list) return;
    setFiles(Array.from(list).slice(0, Math.max(0, MAX_PHOTOS - kept.length)));
    setErrors((e) => ({ ...e, photos: undefined }));
  };

  const updateSpec = (i: number, patch: Partial<Spec>) =>
    setSpecs((list) => list.map((s, idx) => (idx === i ? { ...s, ...patch } : s)));

  const addZone = () => {
    setZoneError(null);
    const city = needsCity(kind) ? (zoneDraft.city === OTHER_CITY ? zoneDraft.custom.trim() : zoneDraft.city) : "";
    if (!zoneDraft.country) return setZoneError("Choisis un pays de livraison");
    if (needsCity(kind) && city.length < 2) return setZoneError("Choisis une ville ou saisis-la");
    if (zoneDraft.details.trim().length < 10) return setZoneError("Décris la livraison ou l'accès (10 caractères minimum)");
    if (zones.some((z) => z.country === zoneDraft.country && z.city === city)) return setZoneError("Cette zone est déjà ajoutée");
    setZones((list) => [...list, { country: zoneDraft.country, city, details: zoneDraft.details.trim() }]);
    setZoneDraft(EMPTY_ZONE);
    setErrors((e) => ({ ...e, zones: undefined }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs = validate(form, kept.length + files.length, files, specs, zones);
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (!supabase || !userId) return setErrors({ form: "Connecte-toi pour publier un produit" });

    setBusy(true);
    try {
      const uploaded: string[] = [];
      for (const file of files) {
        const ext = ((file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "")) || "jpg";
        const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: upErr } = await supabase.storage.from("products").upload(path, file, { contentType: file.type });
        if (upErr) throw upErr;
        uploaded.push(supabase.storage.from("products").getPublicUrl(path).data.publicUrl);
      }

      const photos = [...kept, ...uploaded];
      const payload = {
        kind: form.kind,
        name: form.name.trim(),
        description: form.description.trim(),
        category_id: Number(form.categoryId),
        origin: form.origin,
        price_fcfa: num(form.price),
        promo_price_fcfa: form.promo ? num(form.promo) : null,
        lead_days: needsDelay(form.kind) ? Number(form.leadDays) : 1,
        stock: needsStock(form.kind) ? Number(form.stock) : null,
        delivery: zones,
        photos,
        image_url: photos[0],
        specs: specs
          .filter((s) => s.label.trim() && s.value.trim())
          .map((s) => ({ label: s.label.trim(), value: s.value.trim() })),
      };

      if (product) {
        const { error } = await supabase.from("products").update(payload).eq("id", product.id);
        if (error) throw error;
        setDone(product.id);
      } else {
        const { data, error } = await supabase.from("products").insert(payload).select("id").single();
        if (error) throw error;
        setDone(data.id as number);
      }
    } catch (err) {
      setErrors({ form: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setForm(EMPTY);
    setKept([]);
    setFiles([]);
    setSpecs([{ ...EMPTY_SPEC }]);
    setZones([]);
    setZoneDraft(EMPTY_ZONE);
    setErrors({});
    setDone(null);
  };

  if (done !== null) {
    return (
      <div className="animate-pop rounded-3xl bg-white p-8 text-center shadow-md ring-1 ring-line">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-green text-3xl text-navy">✓</div>
        <h1 className="text-2xl font-extrabold">{editing ? "Modifications enregistrées" : "Produit publié"}</h1>
        <p className="mt-2 text-navy/60">
          {editing ? "Les nouvelles informations sont visibles dans le catalogue." : "Il apparaît maintenant dans le catalogue."}
        </p>
        <a href={`/dashboard/produit?id=${done}`} className="mt-6 block rounded-2xl bg-brand py-4 font-extrabold text-white">
          Voir le produit
        </a>
        {!editing && (
          <button onClick={reset} className="mt-3 w-full rounded-2xl bg-surface py-4 font-bold text-navy">
            Publier un autre produit
          </button>
        )}
      </div>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-extrabold">{editing ? "Modifier le produit" : "Publier un produit"}</h1>
      <p className="mb-5 mt-1 text-sm text-navy/60">Tous les champs sont obligatoires, sauf le prix de réduction et la fiche technique.</p>

      {errors.form && <div className="mb-5 rounded-2xl bg-rose/10 p-4 text-sm font-semibold text-rose">⚠ {errors.form}</div>}

      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <Section n={1} title="Type de produit">
          <div className="grid grid-cols-2 gap-3">
            {KINDS.map((k) => (
              <button
                key={k.value}
                type="button"
                onClick={() => set("kind", k.value)}
                className={`rounded-2xl p-4 text-left transition ${kind === k.value ? "bg-brand text-white shadow-lg shadow-brand/30" : "bg-surface text-navy"}`}
              >
                <span className="text-2xl">{k.icon}</span>
                <p className="mt-2 font-extrabold">{KIND_LABEL[k.value]}</p>
                <p className={`mt-1 text-xs ${kind === k.value ? "text-white/80" : "text-navy/55"}`}>{k.hint}</p>
              </button>
            ))}
          </div>
        </Section>

        <Section n={2} title="Photos">
          <Field label="Photos" error={errors.photos} hint="Jusqu'à 6 photos, 5 Mo maximum chacune. La première sert de couverture.">
            <label className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-6 text-center transition hover:bg-surface ${errors.photos ? "border-rose" : "border-brand/30"}`}>
              <span className="text-3xl">📷</span>
              <span className="font-bold text-brand">
                {kept.length + files.length ? `${kept.length + files.length} photo(s)` : "Ajouter des photos"}
              </span>
              <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => onFiles(e.target.files)} />
            </label>
          </Field>
          {kept.length + previews.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {kept.map((src, i) => (
                <div key={`k${src}`} className="relative aspect-square overflow-hidden rounded-xl bg-surface">
                  <img src={src} alt="" className="h-full w-full object-cover" />
                  {i === 0 && <span className="absolute left-1.5 top-1.5 rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-white">Couverture</span>}
                  <button type="button" onClick={() => setKept((k) => k.filter((_, idx) => idx !== i))} className="absolute right-1.5 top-1.5 rounded-full bg-navy/80 px-2 py-0.5 text-[10px] font-bold text-white">✕</button>
                </div>
              ))}
              {previews.map((src, i) => (
                <div key={src} className="relative aspect-square overflow-hidden rounded-xl bg-surface">
                  <img src={src} alt="" className="h-full w-full object-cover" />
                  {kept.length === 0 && i === 0 && <span className="absolute left-1.5 top-1.5 rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-white">Couverture</span>}
                  <button type="button" onClick={() => setFiles((f) => f.filter((_, idx) => idx !== i))} className="absolute right-1.5 top-1.5 rounded-full bg-navy/80 px-2 py-0.5 text-[10px] font-bold text-white">✕</button>
                </div>
              ))}
            </div>
          )}
        </Section>

        <Section n={3} title="Informations">
          <Field label={kind === "formation" ? "Titre de la formation" : "Nom du produit"} error={errors.name}>
            <input className={inputClass(errors.name)} value={form.name} onChange={(e) => set("name", e.target.value)} />
          </Field>
          <Field label="Catégorie" error={errors.categoryId}>
            <SearchSheet title="Catégorie" options={categoryOptions} value={form.categoryId} onChange={(v) => set("categoryId", v)} placeholder="Choisir une catégorie" error={errors.categoryId} />
          </Field>
          <Field label="Pays d'origine" error={errors.origin}>
            <SearchSheet title="Pays d'origine" options={originOptions} value={form.origin} onChange={(v) => set("origin", v)} placeholder="Choisir le pays" error={errors.origin} />
          </Field>
          <Field label="Description" error={errors.description}>
            <textarea rows={4} className={inputClass(errors.description)} value={form.description} onChange={(e) => set("description", e.target.value)} />
          </Field>
        </Section>

        <Section n={4} title="Prix">
          <Field label="Prix d'achat (FCFA)" error={errors.price} hint="Le prix normal, affiché barré si une réduction existe">
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-navy/40">FCFA</span>
              <input className={`${inputClass(errors.price)} pl-16`} inputMode="numeric" placeholder="0" value={form.price} onChange={(e) => set("price", e.target.value.replace(/\D/g, ""))} />
            </div>
          </Field>
          <Field label="Prix de réduction (FCFA)" optional error={errors.promo} hint="Le prix que paie le client, inférieur au prix d'achat">
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-navy/40">FCFA</span>
              <input className={`${inputClass(errors.promo)} pl-16`} inputMode="numeric" placeholder="0" value={form.promo} onChange={(e) => set("promo", e.target.value.replace(/\D/g, ""))} />
            </div>
          </Field>
        </Section>

        <Section n={5} title={kind === "physique" || kind === "service" ? "Zones de livraison" : "Pays et accès"}>
          {zones.length > 0 && (
            <ul className="flex flex-col gap-2">
              {zones.map((z, i) => (
                <li key={i} className="flex items-start justify-between gap-3 rounded-2xl bg-surface p-4">
                  <div className="min-w-0">
                    <p className="font-bold">
                      {flag(z.country)} {countryName.of(z.country)}
                      {z.city ? ` · ${z.city}` : ""}
                    </p>
                    <p className="mt-1 text-sm text-navy/70">{z.details}</p>
                  </div>
                  <button type="button" onClick={() => setZones((list) => list.filter((_, idx) => idx !== i))} className="shrink-0 rounded-xl bg-rose/10 px-3 py-1.5 text-sm font-bold text-rose">
                    Retirer
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className={`flex flex-col gap-4 rounded-2xl border-2 border-dashed p-4 ${errors.zones ? "border-rose" : "border-brand/30"}`}>
            <p className="text-sm font-bold text-brand">Ajouter une zone</p>
            <Field label="Pays">
              <SearchSheet title="Pays de livraison" options={countryOptions} value={zoneDraft.country} onChange={(v) => setZoneDraft((d) => ({ ...d, country: v, city: "", custom: "" }))} placeholder="Choisir un pays" />
            </Field>
            {needsCity(kind) && (
              <Field label="Ville">
                <SearchSheet title="Ville" options={cityOptions} value={zoneDraft.city} onChange={(v) => setZoneDraft((d) => ({ ...d, city: v }))} placeholder={zoneDraft.country ? "Choisir une ville" : "Choisis d'abord un pays"} disabled={!zoneDraft.country} />
              </Field>
            )}
            {needsCity(kind) && zoneDraft.city === OTHER_CITY && (
              <Field label="Nom de la ville">
                <input className={inputClass()} value={zoneDraft.custom} onChange={(e) => setZoneDraft((d) => ({ ...d, custom: e.target.value }))} />
              </Field>
            )}
            <Field label="Détails" hint={DETAILS_HINT[kind]}>
              <textarea rows={3} className={inputClass()} value={zoneDraft.details} onChange={(e) => setZoneDraft((d) => ({ ...d, details: e.target.value }))} />
            </Field>
            {zoneError && <p className="text-sm font-semibold text-rose">{zoneError}</p>}
            <button type="button" onClick={addZone} className="rounded-2xl bg-brand py-3 font-bold text-white">+ Ajouter cette zone</button>
          </div>
          {errors.zones && <p className="-mt-3 text-xs font-semibold text-rose">{errors.zones}</p>}
        </Section>

        {(needsDelay(kind) || needsStock(kind)) && (
          <Section n={6} title="Délai et stock">
            <div className="grid grid-cols-2 gap-3">
              {needsDelay(kind) && (
                <Field label="Délai (jours)" error={errors.leadDays}>
                  <input className={inputClass(errors.leadDays)} inputMode="numeric" placeholder="25" value={form.leadDays} onChange={(e) => set("leadDays", e.target.value.replace(/\D/g, ""))} />
                </Field>
              )}
              {needsStock(kind) && (
                <Field label="Quantité disponible" error={errors.stock}>
                  <input className={inputClass(errors.stock)} inputMode="numeric" placeholder="100" value={form.stock} onChange={(e) => set("stock", e.target.value.replace(/\D/g, ""))} />
                </Field>
              )}
            </div>
          </Section>
        )}

        <Section n={7} title="Caractéristiques">
          <Field label="Fiche technique" optional error={errors.specs} hint="ex : Durée · 6 semaines">
            <div className="flex flex-col gap-2">
              {specs.map((s, i) => (
                <div key={i} className="flex gap-2">
                  <input className={`${inputClass()} w-2/5`} placeholder="Nom" value={s.label} onChange={(e) => updateSpec(i, { label: e.target.value })} />
                  <input className={`${inputClass()} flex-1`} placeholder="Valeur" value={s.value} onChange={(e) => updateSpec(i, { value: e.target.value })} />
                  <button type="button" onClick={() => setSpecs((list) => list.filter((_, idx) => idx !== i))} disabled={specs.length === 1} className="shrink-0 rounded-2xl bg-rose/10 px-3 font-bold text-rose disabled:opacity-30" aria-label="Supprimer">✕</button>
                </div>
              ))}
              {specs.length < MAX_SPECS && (
                <button type="button" onClick={() => setSpecs((list) => [...list, { ...EMPTY_SPEC }])} className="rounded-2xl border-2 border-brand/20 py-3 font-bold text-brand">
                  + Ajouter une caractéristique
                </button>
              )}
            </div>
          </Field>
        </Section>

        <button disabled={busy} className="rounded-2xl bg-green py-4 text-lg font-extrabold text-navy shadow-lg shadow-navy/20 transition active:scale-[0.98] disabled:opacity-60">
          {busy ? "Enregistrement…" : editing ? "Enregistrer les modifications" : "Publier le produit"}
        </button>
      </form>
    </>
  );
}
