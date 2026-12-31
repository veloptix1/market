"use client";

import { useEffect, useState, type FormEvent } from "react";
import Field, { inputClass } from "@/components/Field";
import SearchSheet, { type Option } from "@/components/SearchSheet";
import { Avatar, Banner, Card, SettingsShell } from "@/components/SettingsShell";
import { ACTIVITIES } from "@/lib/activities";
import { fetchCities, type City } from "@/lib/cities";
import { errorMessage } from "@/lib/errors";
import { fetchMyProfile, type Profile } from "@/lib/profile";
import { supabase } from "@/lib/supabase";

const cleanPhone = (v: string) => v.replace(/[^\d+]/g, "");
const validIntl = (v: string) => /^\+\d{8,15}$/.test(v);

export default function Infos() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [userId, setUserId] = useState("");
  const [form, setForm] = useState({ phone: "", whatsapp: "", activity: "", city: "", neighborhood: "" });
  const [cities, setCities] = useState<City[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const r = await fetchMyProfile();
        setProfile(r.profile);
        setUserId(r.userId);
        setForm({
          phone: r.profile.phone,
          whatsapp: r.profile.whatsapp,
          activity: r.profile.activity,
          city: r.profile.city ?? "",
          neighborhood: r.profile.neighborhood ?? "",
        });
        if (r.profile.country) setCities(await fetchCities(r.profile.country));
      } catch (e) {
        setMsg({ kind: "err", text: errorMessage(e) });
      }
    })();
  }, []);

  const set = (key: keyof typeof form, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
  };

  const uploadAvatar = async (file: File | undefined) => {
    if (!file || !supabase || !profile) return;
    if (!file.type.startsWith("image/") || file.size > 3 * 1024 * 1024) {
      setMsg({ kind: "err", text: "Choisis une image de 3 Mo maximum" });
      return;
    }
    setUploading(true);
    setMsg(null);
    try {
      const ext = ((file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "")) || "jpg";
      const path = `${userId}/avatar-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("avatars").upload(path, file, { contentType: file.type });
      if (upErr) throw upErr;
      const url = supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
      const { error } = await supabase.from("profiles").update({ avatar_url: url }).eq("user_id", userId);
      if (error) throw error;
      setProfile({ ...profile, avatar_url: url });
      setMsg({ kind: "ok", text: "Photo de profil mise à jour" });
    } catch (e) {
      setMsg({ kind: "err", text: errorMessage(e) });
    } finally {
      setUploading(false);
    }
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const errs: Record<string, string> = {};
    if (!validIntl(form.phone)) errs.phone = "Numéro avec indicatif, ex : +237 6 00 00 00 00";
    if (!validIntl(form.whatsapp)) errs.whatsapp = "Numéro WhatsApp avec indicatif";
    if (!form.activity) errs.activity = "Choisis ton activité";
    if (!form.city) errs.city = "Choisis ta ville";
    if (form.neighborhood.trim().length < 2) errs.neighborhood = "Indique ton quartier";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    setMsg(null);
    const { error } = await supabase
      .from("profiles")
      .update({
        phone: form.phone,
        whatsapp: form.whatsapp,
        activity: form.activity,
        city: form.city,
        neighborhood: form.neighborhood.trim(),
        address: `${form.city}, ${form.neighborhood.trim()}`,
      })
      .eq("user_id", userId);
    setBusy(false);
    setMsg(error ? { kind: "err", text: errorMessage(error) } : { kind: "ok", text: "Informations enregistrées" });
  };

  const cityOptions: Option[] = cities.map((c) => ({ value: c.name, label: c.name }));
  const activityOptions: Option[] = ACTIVITIES.map((a) => ({ value: a, label: a }));

  if (!profile) return <SettingsShell title="Informations personnelles">{msg && <Banner kind={msg.kind}>{msg.text}</Banner>}</SettingsShell>;

  return (
    <SettingsShell title="Informations personnelles" subtitle="Ces informations servent à la livraison et au suivi de tes commandes.">
      {msg && <Banner kind={msg.kind}>{msg.text}</Banner>}

      <Card>
        <div className="flex items-center gap-4">
          <Avatar url={profile.avatar_url} name={profile.username} size="h-20 w-20 text-3xl" />
          <div className="min-w-0 flex-1">
            <p className="font-extrabold">@{profile.username}</p>
            <p className="text-xs text-navy/55">Le nom d'utilisateur ne peut pas être modifié.</p>
            <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-brand/10 px-4 py-2 text-sm font-bold text-brand transition hover:bg-brand/15">
              {uploading ? "Envoi…" : "Changer la photo"}
              <input type="file" accept="image/*" className="hidden" disabled={uploading} onChange={(e) => uploadAvatar(e.target.files?.[0])} />
            </label>
          </div>
        </div>
      </Card>

      <Card>
        <form onSubmit={save} noValidate className="flex flex-col gap-5">
          <Field label="Téléphone" error={errors.phone} hint="Avec l'indicatif du pays">
            <input className={inputClass(errors.phone)} inputMode="tel" value={form.phone} onChange={(e) => set("phone", cleanPhone(e.target.value))} />
          </Field>
          <Field label="WhatsApp" error={errors.whatsapp}>
            <input className={inputClass(errors.whatsapp)} inputMode="tel" value={form.whatsapp} onChange={(e) => set("whatsapp", cleanPhone(e.target.value))} />
          </Field>
          <Field label="Activité" error={errors.activity}>
            <SearchSheet title="Ton activité" options={activityOptions} value={form.activity} onChange={(v) => set("activity", v)} placeholder="Choisir ton activité" error={errors.activity} />
          </Field>
          <Field label="Ville" error={errors.city}>
            <SearchSheet title="Ta ville" options={cityOptions} value={form.city} onChange={(v) => set("city", v)} placeholder="Choisir ta ville" emptyText="Aucune ville trouvée" error={errors.city} />
          </Field>
          <Field label="Quartier" error={errors.neighborhood}>
            <input className={inputClass(errors.neighborhood)} value={form.neighborhood} onChange={(e) => set("neighborhood", e.target.value)} />
          </Field>
          <button disabled={busy} className="rounded-2xl bg-brand py-4 font-extrabold text-white shadow-lg shadow-brand/30 transition active:scale-[0.98] disabled:opacity-60">
            {busy ? "Enregistrement…" : "Enregistrer"}
          </button>
        </form>
      </Card>
    </SettingsShell>
  );
}
