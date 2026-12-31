"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Field, { inputClass } from "@/components/Field";
import SearchSheet, { type Option } from "@/components/SearchSheet";
import { errorMessage } from "@/lib/errors";
import { fetchCategories, type Category, type Spec } from "@/lib/products";
import { supabase } from "@/lib/supabase";

const MAX_PHOTOS = 6;
const MAX_SIZE = 5 * 1024 * 1024;
const MAX_SPECS = 12;

type Form = {
  name: string;
  categoryId: string;
  origin: string;
  price: string;
  promo: string;
  leadDays: string;
  stock: string;
  description: string;
};

type Errors = Partial<Record<keyof Form | "photos" | "specs" | "form", string>>;

const EMPTY: Form = {
  name: "", categoryId: "", origin: "", price: "", promo: "", leadDays: "", stock: "", description: "",
};

const num = (s: string) => Number(s.replace(",", "."));
const isMoney = (s: string) => /^\d+([.,]\d{1,2})?$/.test(s) && num(s) > 0;

function validate(f: Form, files: File[], specs: Spec[]): Errors {
  const e: Errors = {};
  if (files.length === 0) e.photos = "Ajoute au moins une photo";
  else if (files.some((x) => !x.type.startsWith("image/") || x.size > MAX_SIZE))
    e.photos = "Chaque photo doit être une image de 5 Mo maximum";
  if (f.name.trim().length < 3) e.name = "Nom : 3 caractères minimum";
  if (!f.categoryId) e.categoryId = "Choisis une catégorie";
  if (!f.origin) e.origin = "Choisis le pays d'origine";
  if (!isMoney(f.price)) e.price = "Entre un prix d'achat valide";
  if (f.promo && (!isMoney(f.promo) || num(f.promo) >= num(f.price)))
    e.promo = "Le prix de réduction doit être inférieur au prix d'achat";
  const days = Number(f.leadDays);
  if (!Number.isInteger(days) || days < 1 || days > 365) e.leadDays = "Entre un délai entre 1 et 365 jours";
  const stock = Number(f.stock);
  if (!Number.isInteger(stock) || stock < 1) e.stock = "Entre la quantité disponible";
  if (f.description.trim().length < 20) e.description = "Décris le produit en 20 caractères minimum";
  const filled = specs.filter((s) => s.label.trim() || s.value.trim());
  if (filled.some((s) => !s.label.trim() || !s.value.trim()))
    e.specs = "Chaque caractéristique doit avoir un nom et une valeur";
  return e;
}

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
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

const EMPTY_SPEC: Spec = { label: "", value: "" };

export default function Publier() {
  const [form, setForm] = useState<Form>(EMPTY);
  const [files, setFiles] = useState<File[]>([]);
  const [specs, setSpecs] = useState<Spec[]>([{ ...EMPTY_SPEC }]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [origins, setOrigins] = useState<{ code: string; name: string; dial_code: string }[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<number | null>(null);

  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);

  useEffect(() => {
    (async () => {
      try {
        setCategories(await fetchCategories());
        if (supabase) {
          const { data } = await supabase
            .from("countries")
            .select("code,name,dial_code")
            .eq("active", true)
            .eq("buy_open", true)
            .order("name");
          setOrigins((data ?? []) as { code: string; name: string; dial_code: string }[]);
          const { data: u } = await supabase.auth.getUser();
          setUserId(u.user?.id ?? null);
        }
      } catch (e) {
        setErrors({ form: errorMessage(e) });
      }
    })();
  }, []);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined, form: undefined }));
  };

  const categoryOptions: Option[] = categories.map((c) => ({ value: String(c.id), label: c.name }));
  const originOptions: Option[] = origins.map((c) => ({ value: c.code, label: c.name, meta: c.dial_code }));

  const onFiles = (list: FileList | null) => {
    if (!list) return;
    setFiles(Array.from(list).slice(0, MAX_PHOTOS));
    setErrors((e) => ({ ...e, photos: undefined }));
  };

  const updateSpec = (i: number, patch: Partial<Spec>) =>
    setSpecs((list) => list.map((s, idx) => (idx === i ? { ...s, ...patch } : s)));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs = validate(form, files, specs);
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (!supabase || !userId) return setErrors({ form: "Connecte-toi pour publier un produit" });

    setBusy(true);
    try {
      const photos: string[] = [];
      for (const file of files) {
        const ext = ((file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "")) || "jpg";
        const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: upErr } = await supabase.storage.from("products").upload(path, file, { contentType: file.type });
        if (upErr) throw upErr;
        photos.push(supabase.storage.from("products").getPublicUrl(path).data.publicUrl);
      }

      const { data, error } = await supabase
        .from("products")
        .insert({
          name: form.name.trim(),
          description: form.description.trim(),
          category_id: Number(form.categoryId),
          origin: form.origin,
          price_usd: num(form.price),
          promo_price_usd: form.promo ? num(form.promo) : null,
          lead_days: Number(form.leadDays),
          stock: Number(form.stock),
          photos,
          image_url: photos[0],
          specs: specs
            .filter((s) => s.label.trim() && s.value.trim())
            .map((s) => ({ label: s.label.trim(), value: s.value.trim() })),
        })
        .select("id")
        .single();
      if (error) throw error;
      setDone(data.id as number);
    } catch (err) {
      setErrors({ form: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setForm(EMPTY);
    setFiles([]);
    setSpecs([{ ...EMPTY_SPEC }]);
    setErrors({});
    setDone(null);
  };

  if (done !== null) {
    return (
      <div className="rounded-3xl bg-white p-8 text-center shadow-md ring-1 ring-line">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-green text-3xl text-navy">✓</div>
        <h1 className="text-2xl font-extrabold">Produit publié</h1>
        <p className="mt-2 text-navy/60">Il apparaît maintenant dans le catalogue.</p>
        <a href={`/dashboard/produit?id=${done}`} className="mt-6 block rounded-2xl bg-brand py-4 font-extrabold text-white">
          Voir mon produit
        </a>
        <button onClick={reset} className="mt-3 w-full rounded-2xl bg-surface py-4 font-bold text-navy">
          Publier un autre produit
        </button>
      </div>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-extrabold">Publier un produit</h1>
      <p className="mb-5 mt-1 text-sm text-navy/60">Tous les champs sont obligatoires, sauf le prix de réduction et les caractéristiques.</p>

      {errors.form && (
        <div className="mb-5 rounded-2xl bg-rose/10 p-4 text-sm font-semibold text-rose">⚠ {errors.form}</div>
      )}

      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <Section n={1} title="Photos">
          <Field label="Photos du produit" error={errors.photos} hint="Jusqu'à 6 photos, 5 Mo maximum chacune. La première sert de couverture.">
            <label className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-6 text-center transition hover:bg-surface ${errors.photos ? "border-rose" : "border-brand/30"}`}>
              <span className="text-3xl">📷</span>
              <span className="font-bold text-brand">{files.length ? `${files.length} photo(s) choisie(s)` : "Ajouter des photos"}</span>
              <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => onFiles(e.target.files)} />
            </label>
          </Field>
          {previews.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {previews.map((src, i) => (
                <div key={src} className="relative aspect-square overflow-hidden rounded-xl bg-surface">
                  <img src={src} alt="" className="h-full w-full object-cover" />
                  {i === 0 && <span className="absolute left-1.5 top-1.5 rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-white">Couverture</span>}
                </div>
              ))}
            </div>
          )}
        </Section>

        <Section n={2} title="Informations">
          <Field label="Nom du produit" error={errors.name}>
            <input className={inputClass(errors.name)} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="ex : Écouteurs sans fil Pro" />
          </Field>
          <Field label="Catégorie" error={errors.categoryId}>
            <SearchSheet title="Catégorie" options={categoryOptions} value={form.categoryId} onChange={(v) => set("categoryId", v)} placeholder="Choisir une catégorie" error={errors.categoryId} />
          </Field>
          <Field label="Pays d'origine" error={errors.origin}>
            <SearchSheet title="Pays d'origine" options={originOptions} value={form.origin} onChange={(v) => set("origin", v)} placeholder="Choisir le pays" error={errors.origin} />
          </Field>
          <Field label="Description" error={errors.description} hint="Matière, usage, ce qui le rend unique…">
            <textarea rows={4} className={inputClass(errors.description)} value={form.description} onChange={(e) => set("description", e.target.value)} />
          </Field>
        </Section>

        <Section n={3} title="Prix">
          <Field label="Prix d'achat (USD)" error={errors.price} hint="Le prix normal, affiché barré si une réduction existe">
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-bold text-navy/40">$</span>
              <input className={`${inputClass(errors.price)} pl-9`} inputMode="decimal" placeholder="0.00" value={form.price} onChange={(e) => set("price", e.target.value)} />
            </div>
          </Field>
          <Field label="Prix de réduction (USD)" optional error={errors.promo} hint="Le prix que paie le client. Doit être inférieur au prix d'achat.">
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-bold text-navy/40">$</span>
              <input className={`${inputClass(errors.promo)} pl-9`} inputMode="decimal" placeholder="0.00" value={form.promo} onChange={(e) => set("promo", e.target.value)} />
            </div>
          </Field>
        </Section>

        <Section n={4} title="Livraison et stock">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Délai (jours)" error={errors.leadDays}>
              <input className={inputClass(errors.leadDays)} inputMode="numeric" placeholder="25" value={form.leadDays} onChange={(e) => set("leadDays", e.target.value.replace(/\D/g, ""))} />
            </Field>
            <Field label="Quantité" error={errors.stock}>
              <input className={inputClass(errors.stock)} inputMode="numeric" placeholder="100" value={form.stock} onChange={(e) => set("stock", e.target.value.replace(/\D/g, ""))} />
            </Field>
          </div>
        </Section>

        <Section n={5} title="Caractéristiques">
          <Field label="Fiche technique" optional error={errors.specs} hint="ex : Autonomie · 24 h">
            <div className="flex flex-col gap-2">
              {specs.map((s, i) => (
                <div key={i} className="flex gap-2">
                  <input className={`${inputClass()} w-2/5`} placeholder="Nom" value={s.label} onChange={(e) => updateSpec(i, { label: e.target.value })} />
                  <input className={`${inputClass()} flex-1`} placeholder="Valeur" value={s.value} onChange={(e) => updateSpec(i, { value: e.target.value })} />
                  <button
                    type="button"
                    onClick={() => setSpecs((list) => list.filter((_, idx) => idx !== i))}
                    disabled={specs.length === 1}
                    className="shrink-0 rounded-2xl bg-rose/10 px-3 font-bold text-rose disabled:opacity-30"
                    aria-label="Supprimer"
                  >
                    ✕
                  </button>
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

        <button
          disabled={busy}
          className="rounded-2xl bg-green py-4 text-lg font-extrabold text-navy shadow-lg shadow-navy/20 transition active:scale-[0.98] disabled:opacity-60"
        >
          {busy ? "Publication en cours…" : "Publier le produit"}
        </button>
      </form>
    </>
  );
}
