"use client";

import { useEffect, useMemo, useState } from "react";
import Field, { inputClass } from "@/components/Field";
import SearchSheet, { type Option } from "@/components/SearchSheet";
import { useMaxPhotos } from "@/lib/app-settings";
import { fetchCities, type City } from "@/lib/cities";
import { flag, type Country } from "@/lib/countries";
import { errorMessage } from "@/lib/errors";
import { countryName, fetchCategories, KIND_LABEL, photosOf, type Category, type DeliveryZone, type Kind, type Product, type Spec } from "@/lib/products";
import { supabase } from "@/lib/supabase";

const MAX_SIZE = 5 * 1024 * 1024;
const STEPS = ["Type", "Photos", "Infos", "Prix", "Livraison", "Valider"];
const OTHER_CITY = "__other__";

const KINDS: { value: Kind; hint: string; icon: string; tone: string }[] = [
  { value: "physique", hint: "Expédié et livré", icon: "📦", tone: "from-sky/50 to-brand/30" },
  { value: "formation", hint: "Cours et certificat", icon: "🎓", tone: "from-gold/50 to-orange/30" },
  { value: "en_ligne", hint: "Fichier ou licence", icon: "💻", tone: "from-brand/40 to-navy/30" },
  { value: "service", hint: "Prestation", icon: "🛠", tone: "from-green/50 to-sky/30" },
];

const needsCity = (k: Kind) => k === "physique" || k === "service";
const needsStock = (k: Kind) => k === "physique";
const needsDelay = (k: Kind) => k === "physique" || k === "service";

type Form = {
  kind: Kind; name: string; categoryId: string; origin: string; price: string; onPromo: boolean;
  promo: string; leadDays: string; stock: string; description: string;
};
type Errors = Partial<Record<keyof Form | "photos" | "zones" | "form", string>>;

const isAmount = (s: string) => /^\d+$/.test(s) && Number(s) > 0;

function toForm(p?: Product): Form {
  if (!p) return { kind: "physique", name: "", categoryId: "", origin: "", price: "", onPromo: false, promo: "", leadDays: "", stock: "", description: "" };
  return {
    kind: p.kind, name: p.name, categoryId: p.category_id ? String(p.category_id) : "", origin: p.origin,
    price: String(p.price_fcfa), onPromo: p.promo_price_fcfa != null, promo: p.promo_price_fcfa ? String(p.promo_price_fcfa) : "",
    leadDays: String(p.lead_days), stock: p.stock ? String(p.stock) : "", description: p.description ?? "",
  };
}

function Toggle({ on, onChange, label, sub }: { on: boolean; onChange: (v: boolean) => void; label: string; sub: string }) {
  return (
    <button type="button" onClick={() => onChange(!on)} className="flex w-full items-center justify-between gap-4 rounded-2xl bg-surface p-4 text-left active:scale-[0.99]">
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

export default function AppProductForm({ product }: { product?: Product }) {
  const maxPhotos = useMaxPhotos();
  const editing = Boolean(product);
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<Form>(toForm(product));
  const [kept, setKept] = useState<string[]>(product ? photosOf(product) : []);
  const [files, setFiles] = useState<File[]>([]);
  const [specs, setSpecs] = useState<Spec[]>(product?.specs ?? []);
  const [zones, setZones] = useState<DeliveryZone[]>(product?.delivery ?? []);
  const [zone, setZone] = useState({ country: "", city: "", custom: "", details: "" });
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
  const photoCount = kept.length + files.length;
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
    if (!zone.country || !needsCity(kind)) return setZoneCities([]);
    fetchCities(zone.country).then(setZoneCities).catch(() => setZoneCities([]));
  }, [zone.country, kind]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const validateStep = (s: number): Errors => {
    const e: Errors = {};
    if (s === 1) {
      if (photoCount === 0) e.photos = "Ajoute au moins une photo";
      else if (photoCount > maxPhotos) e.photos = `Maximum ${maxPhotos} photos`;
      else if (files.some((f) => !f.type.startsWith("image/") || f.size > MAX_SIZE)) e.photos = "Images uniquement, 5 Mo maximum";
    }
    if (s === 2) {
      if (form.name.trim().length < 3) e.name = "Nom : 3 caractères minimum";
      if (!form.categoryId) e.categoryId = "Choisis une catégorie";
      if (!form.origin) e.origin = "Choisis le pays d'origine";
      if (form.description.trim().length < 20) e.description = "Décris le produit en 20 caractères minimum";
    }
    if (s === 3) {
      if (!isAmount(form.price)) e.price = "Prix d'achat en FCFA";
      if (form.onPromo && (!isAmount(form.promo) || Number(form.promo) >= Number(form.price))) e.promo = "Prix promo inférieur au prix d'achat";
      if (needsDelay(kind) && !(Number(form.leadDays) >= 1 && Number(form.leadDays) <= 365)) e.leadDays = "Délai entre 1 et 365 jours";
      if (needsStock(kind) && !(Number(form.stock) >= 1)) e.stock = "Quantité disponible";
    }
    if (s === 4 && zones.length === 0) e.zones = "Ajoute au moins une zone";
    return e;
  };

  const next = () => {
    const e = validateStep(step);
    setErrors(e);
    if (Object.keys(e).length === 0) {
      setStep((s) => Math.min(s + 1, STEPS.length - 1));
      window.scrollTo({ top: 0 });
    }
  };

  const back = () => {
    setErrors({});
    if (step === 0) {
      if (window.history.length > 1) window.history.back();
      else window.location.href = editing ? `/dashboard/produit?id=${product?.id}` : "/dashboard";
    } else {
      setStep((s) => s - 1);
    }
  };

  const addZone = () => {
    setZoneError(null);
    const city = needsCity(kind) ? (zone.city === OTHER_CITY ? zone.custom.trim() : zone.city) : "";
    if (!zone.country) return setZoneError("Choisis un pays");
    if (needsCity(kind) && city.length < 2) return setZoneError("Choisis ou saisis une ville");
    if (zone.details.trim().length < 10) return setZoneError("Décris la livraison (10 caractères minimum)");
    if (zones.some((z) => z.country === zone.country && z.city === city)) return setZoneError("Zone déjà ajoutée");
    setZones((list) => [...list, { country: zone.country, city, details: zone.details.trim() }]);
    setZone({ country: "", city: "", custom: "", details: "" });
    setErrors((e) => ({ ...e, zones: undefined }));
  };

  const submit = async () => {
    for (let s = 1; s < STEPS.length - 1; s++) {
      const e = validateStep(s);
      if (Object.keys(e).length) {
        setErrors(e);
        setStep(s);
        return;
      }
    }
    if (!supabase || !userId) return setErrors({ form: "Connecte-toi pour publier" });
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
        price_fcfa: Number(form.price),
        promo_price_fcfa: form.onPromo ? Number(form.promo) : null,
        lead_days: needsDelay(kind) ? Number(form.leadDays) : 1,
        stock: needsStock(kind) ? Number(form.stock) : null,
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
    } catch (e) {
      setErrors({ form: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  if (done !== null) {
    return (
      <div className="animate-pop flex min-h-[70dvh] flex-col items-center justify-center text-center">
        <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-green to-sky text-5xl text-white shadow-2xl shadow-green/30">✓</div>
        <h1 className="text-2xl font-extrabold">{editing ? "Modifications enregistrées" : "Produit publié"}</h1>
        <p className="mt-2 max-w-xs text-navy/60">Il est visible dans le catalogue.</p>
        <a href={`/dashboard/produit?id=${done}`} className="mt-8 w-full max-w-xs rounded-2xl bg-gradient-to-r from-brand to-sky py-4 font-extrabold text-white">Voir le produit</a>
        {!editing && <a href="/dashboard" className="mt-3 w-full max-w-xs rounded-2xl bg-surface py-4 font-bold text-navy">Retour au catalogue</a>}
      </div>
    );
  }

  const primaryLabel = step === STEPS.length - 1 ? (busy ? "Envoi en cours…" : editing ? "Enregistrer" : "Publier le produit") : "Continuer";

  return (
    <div className="flex min-h-dvh flex-col pb-40">
      <header className="sticky top-0 z-30 -mx-4 bg-surface/95 px-4 pb-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <button onClick={back} aria-label="Retour" className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-line">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="m15 6-6 6 6 6" /></svg>
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-navy/45">Étape {step + 1} sur {STEPS.length}</p>
            <h1 className="truncate text-xl font-extrabold">{editing ? "Modifier" : "Publier"} · {STEPS[step]}</h1>
          </div>
        </div>
        <div className="mt-3 flex gap-1.5">
          {STEPS.map((_, i) => (
            <span key={i} className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${i <= step ? "bg-gradient-to-r from-sky to-brand" : "bg-line"}`} />
          ))}
        </div>
      </header>

      <div key={step} className="animate-fade-up mt-5 flex flex-col gap-5">
        {errors.form && <p className="rounded-2xl bg-rose/10 p-4 text-sm font-semibold text-rose">⚠ {errors.form}</p>}

        {step === 0 && (
          <div className="grid grid-cols-2 gap-3">
            {KINDS.map((k) => (
              <button key={k.value} type="button" onClick={() => set("kind", k.value)} className={`rounded-3xl bg-gradient-to-br p-5 text-left transition active:scale-[0.97] ${k.tone} ${kind === k.value ? "ring-2 ring-brand shadow-xl" : "ring-1 ring-line"}`}>
                <span className="text-3xl">{k.icon}</span>
                <p className="mt-3 font-extrabold leading-tight">{KIND_LABEL[k.value]}</p>
                <p className="mt-1 text-xs text-navy/60">{k.hint}</p>
              </button>
            ))}
          </div>
        )}

        {step === 1 && (
          <div className="flex flex-col gap-4">
            <label className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[1.75rem] border-2 border-dashed bg-white p-8 text-center ${errors.photos ? "border-rose" : "border-brand/40"}`}>
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-sky to-brand text-3xl text-white shadow-lg shadow-brand/30">＋</span>
              <span className="font-extrabold text-brand">Ajouter des photos</span>
              <span className="text-xs text-navy/50">{photoCount} / {maxPhotos} · 5 Mo max chacune</span>
              <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => {
                const list = Array.from(e.target.files ?? []);
                setFiles((f) => [...f, ...list].slice(0, Math.max(0, maxPhotos - kept.length)));
                setErrors((x) => ({ ...x, photos: undefined }));
              }} />
            </label>
            {errors.photos && <p className="text-sm font-semibold text-rose">{errors.photos}</p>}
            {(kept.length > 0 || previews.length > 0) && (
              <div className="grid grid-cols-3 gap-2">
                {kept.map((src, i) => (
                  <div key={`k${src}`} className="relative aspect-square overflow-hidden rounded-2xl ring-1 ring-line">
                    <img src={src} alt="" className="h-full w-full object-cover" />
                    {i === 0 && <span className="absolute left-1.5 top-1.5 rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-white">Couverture</span>}
                    <button type="button" onClick={() => setKept((k) => k.filter((_, idx) => idx !== i))} className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-navy/80 text-xs font-bold text-white">✕</button>
                  </div>
                ))}
                {previews.map((src, i) => (
                  <div key={src} className="relative aspect-square overflow-hidden rounded-2xl ring-1 ring-line">
                    <img src={src} alt="" className="h-full w-full object-cover" />
                    {kept.length === 0 && i === 0 && <span className="absolute left-1.5 top-1.5 rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-white">Couverture</span>}
                    <button type="button" onClick={() => setFiles((f) => f.filter((_, idx) => idx !== i))} className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-navy/80 text-xs font-bold text-white">✕</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="flex flex-col gap-4">
            <Field label={kind === "formation" ? "Titre de la formation" : "Nom du produit"} error={errors.name}>
              <input className={inputClass(errors.name)} value={form.name} onChange={(e) => set("name", e.target.value)} />
            </Field>
            <Field label="Catégorie" error={errors.categoryId}>
              <SearchSheet title="Catégorie" options={categories.map((c): Option => ({ value: String(c.id), label: c.name }))} value={form.categoryId} onChange={(v) => set("categoryId", v)} placeholder="Choisir" error={errors.categoryId} />
            </Field>
            <Field label="Pays d'origine" error={errors.origin}>
              <SearchSheet title="Pays d'origine" options={origins.map((c): Option => ({ value: c.code, label: c.name, icon: flag(c.code) }))} value={form.origin} onChange={(v) => set("origin", v)} placeholder="Choisir" error={errors.origin} />
            </Field>
            <Field label="Description" error={errors.description}>
              <textarea rows={4} className={inputClass(errors.description)} value={form.description} onChange={(e) => set("description", e.target.value)} />
            </Field>
            <div className="rounded-[1.5rem] bg-white p-4 ring-1 ring-line">
              <p className="mb-3 font-bold">Caractéristiques <span className="text-xs font-normal text-navy/50">(facultatif)</span></p>
              <div className="flex flex-col gap-2">
                {specs.map((s, i) => (
                  <div key={i} className="flex gap-2">
                    <input className={`${inputClass()} w-2/5`} placeholder="Nom" value={s.label} onChange={(e) => setSpecs((l) => l.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
                    <input className={`${inputClass()} flex-1`} placeholder="Valeur" value={s.value} onChange={(e) => setSpecs((l) => l.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} />
                    <button type="button" onClick={() => setSpecs((l) => l.filter((_, j) => j !== i))} className="shrink-0 rounded-2xl bg-rose/10 px-3 font-bold text-rose">✕</button>
                  </div>
                ))}
                {specs.length < 12 && <button type="button" onClick={() => setSpecs((l) => [...l, { label: "", value: "" }])} className="rounded-2xl border-2 border-dashed border-brand/30 py-3 font-bold text-brand">+ Ajouter</button>}
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="flex flex-col gap-4">
            <Field label="Prix normal (FCFA)" error={errors.price}>
              <input className={inputClass(errors.price)} inputMode="numeric" placeholder="0" value={form.price} onChange={(e) => set("price", e.target.value.replace(/\D/g, ""))} />
            </Field>
            <Toggle on={form.onPromo} onChange={(v) => set("onPromo", v)} label="Mettre en promotion" sub="Le client verra le prix barré et la réduction" />
            {form.onPromo && (
              <Field label="Prix promo (FCFA)" error={errors.promo}>
                <input className={inputClass(errors.promo)} inputMode="numeric" placeholder="0" value={form.promo} onChange={(e) => set("promo", e.target.value.replace(/\D/g, ""))} />
              </Field>
            )}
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
        )}

        {step === 4 && (
          <div className="flex flex-col gap-4">
            {zones.map((z, i) => (
              <div key={i} className="flex items-start justify-between gap-3 rounded-2xl border-l-4 border-brand bg-white p-4 shadow-sm">
                <div className="min-w-0">
                  <p className="font-bold">{flag(z.country)} {countryName.of(z.country)}{z.city ? ` · ${z.city}` : ""}</p>
                  <p className="mt-1 text-sm text-navy/65">{z.details}</p>
                </div>
                <button type="button" onClick={() => setZones((l) => l.filter((_, j) => j !== i))} className="shrink-0 rounded-xl bg-rose/10 px-3 py-1.5 text-sm font-bold text-rose">Retirer</button>
              </div>
            ))}
            <div className={`flex flex-col gap-4 rounded-[1.5rem] border-2 border-dashed bg-white p-4 ${errors.zones ? "border-rose" : "border-brand/30"}`}>
              <p className="font-extrabold text-brand">+ Ajouter une zone</p>
              <Field label="Pays">
                <SearchSheet title="Pays de livraison" options={deliveryCountries.map((c): Option => ({ value: c.code, label: c.name, icon: flag(c.code) }))} value={zone.country} onChange={(v) => setZone((z) => ({ ...z, country: v, city: "", custom: "" }))} placeholder="Choisir" />
              </Field>
              {needsCity(kind) && (
                <Field label="Ville">
                  <SearchSheet title="Ville" options={[...zoneCities.map((c): Option => ({ value: c.name, label: c.name })), { value: OTHER_CITY, label: "Autre ville" }]} value={zone.city} onChange={(v) => setZone((z) => ({ ...z, city: v }))} placeholder={zone.country ? "Choisir" : "Choisis un pays d'abord"} disabled={!zone.country} />
                </Field>
              )}
              {needsCity(kind) && zone.city === OTHER_CITY && (
                <Field label="Nom de la ville">
                  <input className={inputClass()} value={zone.custom} onChange={(e) => setZone((z) => ({ ...z, custom: e.target.value }))} />
                </Field>
              )}
              <Field label="Détails">
                <textarea rows={3} className={inputClass()} value={zone.details} onChange={(e) => setZone((z) => ({ ...z, details: e.target.value }))} />
              </Field>
              {zoneError && <p className="text-sm font-semibold text-rose">{zoneError}</p>}
              <button type="button" onClick={addZone} className="rounded-2xl bg-brand py-3 font-bold text-white">Ajouter cette zone</button>
            </div>
            {errors.zones && <p className="text-sm font-semibold text-rose">{errors.zones}</p>}
          </div>
        )}

        {step === 5 && (
          <div className="flex flex-col gap-4">
            <div className="overflow-hidden rounded-[1.75rem] bg-white shadow-md ring-1 ring-line">
              <div className="flex gap-3 p-4">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-surface">
                  {(kept[0] ?? previews[0]) ? <img src={kept[0] ?? previews[0]} alt="" className="h-full w-full object-cover" /> : null}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-extrabold">{form.name || "Sans nom"}</p>
                  <p className="text-sm text-navy/60">{KIND_LABEL[kind]}</p>
                  <p className="mt-1 font-extrabold text-brand">{form.price ? `${Number(form.price).toLocaleString("fr-FR")} FCFA` : "—"}{form.onPromo && form.promo ? ` → ${Number(form.promo).toLocaleString("fr-FR")}` : ""}</p>
                </div>
              </div>
              <div className="grid grid-cols-3 divide-x divide-line border-t border-line text-center text-xs">
                <div className="p-3"><p className="font-extrabold">{photoCount}</p><p className="text-navy/50">photos</p></div>
                <div className="p-3"><p className="font-extrabold">{zones.length}</p><p className="text-navy/50">zones</p></div>
                <div className="p-3"><p className="font-extrabold">{specs.filter((s) => s.label && s.value).length}</p><p className="text-navy/50">caract.</p></div>
              </div>
            </div>
            {errors.form && <p className="text-sm font-semibold text-rose">{errors.form}</p>}
          </div>
        )}
      </div>

      <div className="fixed inset-x-3 bottom-3 z-50 flex gap-3 rounded-[1.75rem] bg-white p-2 shadow-2xl ring-1 ring-line" style={{ paddingBottom: "calc(0.5rem + env(safe-area-inset-bottom))" }}>
        {step > 0 && (
          <button type="button" onClick={back} className="rounded-2xl bg-surface px-5 py-4 font-bold text-navy">Retour</button>
        )}
        <button
          type="button"
          disabled={busy}
          onClick={step === STEPS.length - 1 ? submit : next}
          className="flex-1 rounded-2xl bg-gradient-to-r from-sky via-brand to-brand py-4 text-base font-extrabold text-white shadow-lg shadow-brand/30 transition active:scale-[0.98] disabled:opacity-60"
        >
          {primaryLabel}
        </button>
      </div>
    </div>
  );
}
