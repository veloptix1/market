"use client";

import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import Field, { inputClass } from "@/components/Field";
import { useMaxPhotos } from "@/lib/app-settings";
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

const MAX_SIZE = 5 * 1024 * 1024;
const MAX_SPECS = 12;
const OTHER_CITY = "__other__";

const KINDS: { value: Kind; hint: string; icon: string; tone: string }[] = [
  { value: "physique", hint: "Expédié et livré", icon: "📦", tone: "from-sky/40 to-brand/20" },
  { value: "formation", hint: "Cours et certificat", icon: "🎓", tone: "from-gold/40 to-orange/20" },
  { value: "en_ligne", hint: "Fichier ou licence", icon: "💻", tone: "from-brand/30 to-navy/10" },
  { value: "service", hint: "Prestation", icon: "🛠", tone: "from-green/40 to-sky/20" },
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
  onPromo: boolean;
  promo: string;
  leadDays: string;
  stock: string;
  description: string;
};

type ZoneDraft = { country: string; city: string; custom: string; details: string };
type Errors = Partial<Record<keyof Form | "photos" | "specs" | "zones" | "form", string>>;

const EMPTY: Form = {
  kind: "physique", name: "", categoryId: "", origin: "", price: "", onPromo: false,
  promo: "", leadDays: "", stock: "", description: "",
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
    onPromo: p.promo_price_fcfa != null,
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
  if (f.onPromo && (!isAmount(f.promo) || num(f.promo) >= num(f.price)))
    e.promo = "Le prix promo doit être en FCFA et inférieur au prix d'achat";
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
  if (filled.some((s) => !s.label.trim() || !s.value.trim())) e.specs = "Chaque caractéristique doit avoir un nom et une valeur";
  return e;
}

function Section({ n, icon, tone, title, hint, children }: { n: number; icon: string; tone: string; title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="animate-fade-up overflow-hidden rounded-[1.75rem] bg-white p-5 shadow-md ring-1 ring-line">
      <div className="mb-5 flex items-center gap-3">
        <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-xl ${tone}`}>{icon}</span>
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-navy/40">Étape {n}</p>
          <h2 className="font-extrabold leading-tight">{title}</h2>
          {hint && <p className="mt-0.5 text-xs text-navy/55">{hint}</p>}
        </div>
      </div>
      <div className="flex flex-col gap-5">{children}</div>
    </section>
  );
}

function Switch({ on, onChange, label, sub }: { on: boolean; onChange: (v: boolean) => void; label: string; sub: string }) {
  return (
    <button type="button" onClick={() => onChange(!on)} className="flex w-full items-center justify-between gap-4 rounded-2xl bg-surface p-4 text-left transition active:scale-[0.99]">
      <span>
        <span className="block font-bold">{label}</span>
        <span className="block text-xs text-navy/55">{sub}</span>
      </span>
      <span className={`relative h-7 w-12 shrink-0 rounded-full transition ${on ? "bg-green" : "bg-line"}`}>
        <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition ${on ? "left-[22px]" : "left-0.5"}`} />
      </span>
    </button>
  );
}

export default function ProductForm({ product }: { product?: Product }) {
  const maxPhotos = useMaxPhotos();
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
  const price = Number(form.price) || 0;
  const promoPrice = Number(form.promo) || 0;
  const discount = form.onPromo && price > 0 && promoPrice > 0 && promoPrice < price ? Math.round((1 - promoPrice / price) * 100) : 0;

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
    fetchCities(zoneDraft.country).then(setZoneCities).catch((e) => setZoneError(errorMessage(e)));
  }, [zoneDraft.country, kind]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined, form: undefined }));
  };

  const categoryOptions: Option[] = categories.map((c) => ({ value: String(c.id), label: c.name }));
  const originOptions: Option[] = origins.map((c) => ({ value: c.code, label: c.name, meta: c.dial_code, icon: flag(c.code) }));
  const countryOptions: Option[] = deliveryCountries.map((c) => ({ value: c.code, label: c.name, meta: c.dial_code, icon: flag(c.code) }));
  const cityOptions: Option[] = [...zoneCities.map((c) => ({ value: c.name, label: c.name })), { value: OTHER_CITY, label: "Autre ville (saisir)" }];

  const onFiles = (list: FileList | null) => {
    if (!list) return;
    setFiles(Array.from(list).slice(0, Math.max(0, maxPhotos - kept.length)));
    setErrors((e) => ({ ...e, photos: undefined }));
  };

  const updateSpec = (i: number, patch: Partial<Spec>) => setSpecs((list) => list.map((s, idx) => (idx === i ? { ...s, ...patch } : s)));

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
        promo_price_fcfa: form.onPromo ? num(form.promo) : null,
        lead_days: needsDelay(form.kind) ? Number(form.leadDays) : 1,
        stock: needsStock(form.kind) ? Number(form.stock) : null,
        delivery: zones,
        photos,
        image_url: photos[0],
        specs: specs.filter((s) => s.label.trim() && s.value.trim()).map((s) => ({ label: s.label.trim(), value: s.value.trim() })),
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
      <div className="animate-pop overflow-hidden rounded-[2rem] bg-white p-8 text-center shadow-xl ring-1 ring-line">
        <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-green to-sky text-4xl text-white shadow-lg shadow-green/30">✓</div>
        <h1 className="text-2xl font-extrabold">{editing ? "Modifications enregistrées" : "Produit publié"}</h1>
        <p className="mt-2 text-navy/60">{editing ? "Les nouvelles informations sont visibles dans le catalogue." : "Il apparaît maintenant dans le catalogue."}</p>
        <a href={`/dashboard/produit?id=${done}`} className="mt-6 block rounded-2xl bg-gradient-to-r from-brand to-sky py-4 font-extrabold text-white shadow-lg shadow-brand/30">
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
    <div className="flex flex-col gap-5 pb-6">
      <header className="flex items-center gap-4 pt-4">
        <a href={product ? `/dashboard/produit?id=${product.id}` : "/dashboard"} aria-label="Retour" className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-navy shadow-sm ring-1 ring-line">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="m15 6-6 6 6 6" /></svg>
        </a>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">{editing ? "Modifier le produit" : "Publier un produit"}</h1>
          <p className="text-xs text-navy/55">Les champs marqués comme obligatoires doivent être remplis.</p>
        </div>
      </header>

      {errors.form && <div className="animate-pop rounded-2xl bg-rose/10 p-4 text-sm font-semibold text-rose">⚠ {errors.form}</div>}

      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <Section n={1} icon="🧭" tone="from-brand/25 to-sky/20" title="Type de produit">
          <div className="grid grid-cols-2 gap-3">
            {KINDS.map((k) => (
              <button key={k.value} type="button" onClick={() => set("kind", k.value)} className={`rounded-2xl bg-gradient-to-br p-4 text-left transition active:scale-[0.97] ${k.tone} ${kind === k.value ? "ring-2 ring-brand shadow-lg shadow-brand/20" : "ring-1 ring-line"}`}>
                <span className="text-2xl">{k.icon}</span>
                <p className="mt-2 font-extrabold leading-tight">{KIND_LABEL[k.value]}</p>
                <p className="mt-1 text-xs text-navy/60">{k.hint}</p>
              </button>
            ))}
          </div>
        </Section>

        <Section n={2} icon="📷" tone="from-gold/35 to-orange/20" title="Photos" hint={`Jusqu'à ${maxPhotos} photos, 5 Mo max. La première est la couverture.`}>
          <Field label="Photos" error={errors.photos}>
            <label className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[1.5rem] border-2 border-dashed bg-surface p-6 text-center transition hover:bg-brand/5 ${errors.photos ? "border-rose" : "border-brand/30"}`}>
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-sky to-brand text-2xl text-white shadow-lg shadow-brand/30">＋</span>
              <span className="font-bold text-brand">{kept.length + files.length ? `${kept.length + files.length} photo(s) sélectionnée(s)` : "Ajouter des photos"}</span>
              <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => onFiles(e.target.files)} />
            </label>
          </Field>
          {kept.length + previews.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {kept.map((src, i) => (
                <div key={`k${src}`} className="relative aspect-square overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
                  <img src={src} alt="" className="h-full w-full object-cover" />
                  {i === 0 && <span className="absolute left-1.5 top-1.5 rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-white">Couverture</span>}
                  <button type="button" onClick={() => setKept((k) => k.filter((_, idx) => idx !== i))} className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-navy/80 text-[11px] font-bold text-white">✕</button>
                </div>
              ))}
              {previews.map((src, i) => (
                <div key={src} className="relative aspect-square overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
                  <img src={src} alt="" className="h-full w-full object-cover" />
                  {kept.length === 0 && i === 0 && <span className="absolute left-1.5 top-1.5 rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-white">Couverture</span>}
                  <button type="button" onClick={() => setFiles((f) => f.filter((_, idx) => idx !== i))} className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-navy/80 text-[11px] font-bold text-white">✕</button>
                </div>
              ))}
            </div>
          )}
        </Section>

        <Section n={3} icon="📝" tone="from-green/30 to-sky/20" title="Informations">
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

        <Section n={4} icon="💰" tone="from-gold/35 to-rose/20" title="Prix et promotion">
          <Field label="Prix normal (FCFA)" error={errors.price}>
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-navy/40">FCFA</span>
              <input className={`${inputClass(errors.price)} pl-16`} inputMode="numeric" placeholder="0" value={form.price} onChange={(e) => set("price", e.target.value.replace(/\D/g, ""))} />
            </div>
          </Field>

          <Switch
            on={form.onPromo}
            onChange={(v) => set("onPromo", v)}
            label="Mettre ce produit en promotion"
            sub="Le client verra le prix barré et le pourcentage de réduction."
          />

          {form.onPromo && (
            <div className="animate-pop flex flex-col gap-3 rounded-2xl bg-gradient-to-r from-rose/10 to-gold/15 p-4">
              <Field label="Prix promo (FCFA)" error={errors.promo}>
                <div className="relative">
                  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-navy/40">FCFA</span>
                  <input className={`${inputClass(errors.promo)} pl-16`} inputMode="numeric" placeholder="0" value={form.promo} onChange={(e) => set("promo", e.target.value.replace(/\D/g, ""))} />
                </div>
              </Field>
              {discount > 0 && (
                <p className="text-sm font-bold text-rose">Réduction de {discount} % sur le prix normal</p>
              )}
            </div>
          )}
        </Section>

        <Section n={5} icon="🚚" tone="from-sky/30 to-brand/20" title={kind === "physique" || kind === "service" ? "Zones de livraison" : "Pays et accès"}>
          {zones.length > 0 && (
            <ul className="flex flex-col gap-2">
              {zones.map((z, i) => (
                <li key={i} className="flex items-start justify-between gap-3 rounded-2xl border-l-4 border-brand bg-surface p-4">
                  <div className="min-w-0">
                    <p className="font-bold">{flag(z.country)} {countryName.of(z.country)}{z.city ? ` · ${z.city}` : ""}</p>
                    <p className="mt-1 text-sm text-navy/70">{z.details}</p>
                  </div>
                  <button type="button" onClick={() => setZones((list) => list.filter((_, idx) => idx !== i))} className="shrink-0 rounded-xl bg-rose/10 px-3 py-1.5 text-sm font-bold text-rose">Retirer</button>
                </li>
              ))}
            </ul>
          )}

          <div className={`flex flex-col gap-4 rounded-[1.5rem] border-2 border-dashed bg-surface p-4 ${errors.zones ? "border-rose" : "border-brand/30"}`}>
            <p className="text-sm font-extrabold text-brand">+ Ajouter une zone</p>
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
            <button type="button" onClick={addZone} className="rounded-2xl bg-brand py-3 font-bold text-white shadow-md shadow-brand/25 active:scale-[0.98]">Ajouter cette zone</button>
          </div>
          {errors.zones && <p className="-mt-3 text-xs font-semibold text-rose">{errors.zones}</p>}
        </Section>

        {(needsDelay(kind) || needsStock(kind)) && (
          <Section n={6} icon="📦" tone="from-green/30 to-gold/20" title="Délai et stock">
            <div className="grid grid-cols-2 gap-3">
              {needsDelay(kind) && (
                <Field label="Délai (jours)" error={errors.leadDays}>
                  <input className={inputClass(errors.leadDays)} inputMode="numeric" placeholder="25" value={form.leadDays} onChange={(e) => set("leadDays", e.target.value.replace(/\D/g, ""))} />
                </Field>
              )}
              {needsStock(kind) && (
                <Field label="Quantité" error={errors.stock}>
                  <input className={inputClass(errors.stock)} inputMode="numeric" placeholder="100" value={form.stock} onChange={(e) => set("stock", e.target.value.replace(/\D/g, ""))} />
                </Field>
              )}
            </div>
          </Section>
        )}

        <Section n={7} icon="🧾" tone="from-navy/15 to-brand/15" title="Caractéristiques" hint="Facultatif. Ex : Durée · 6 semaines">
          <Field label="Fiche technique" error={errors.specs}>
            <div className="flex flex-col gap-2">
              {specs.map((s, i) => (
                <div key={i} className="flex gap-2">
                  <input className={`${inputClass()} w-2/5`} placeholder="Nom" value={s.label} onChange={(e) => updateSpec(i, { label: e.target.value })} />
                  <input className={`${inputClass()} flex-1`} placeholder="Valeur" value={s.value} onChange={(e) => updateSpec(i, { value: e.target.value })} />
                  <button type="button" onClick={() => setSpecs((list) => list.filter((_, idx) => idx !== i))} disabled={specs.length === 1} className="shrink-0 rounded-2xl bg-rose/10 px-3 font-bold text-rose disabled:opacity-30" aria-label="Supprimer">✕</button>
                </div>
              ))}
              {specs.length < MAX_SPECS && (
                <button type="button" onClick={() => setSpecs((list) => [...list, { ...EMPTY_SPEC }])} className="rounded-2xl border-2 border-dashed border-brand/30 py-3 font-bold text-brand">+ Ajouter une caractéristique</button>
              )}
            </div>
          </Field>
        </Section>

        <button disabled={busy} className="rounded-2xl bg-gradient-to-r from-brand via-sky to-brand bg-[length:200%_100%] py-4 text-lg font-extrabold text-white shadow-xl shadow-brand/30 transition active:scale-[0.98] disabled:opacity-60">
          {busy ? "Enregistrement…" : editing ? "Enregistrer les modifications" : "Publier le produit"}
        </button>
      </form>
    </div>
  );
}
