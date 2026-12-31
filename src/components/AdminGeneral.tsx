"use client";

import { useEffect, useState } from "react";
import ImageUploader from "@/components/ImageUploader";
import { fetchAppSettings } from "@/lib/app-settings";
import { errorMessage } from "@/lib/errors";
import { supabase } from "@/lib/supabase";

const field = "w-full rounded-xl border border-line bg-white p-3 outline-none focus:border-brand";

export default function AdminGeneral() {
  const [name, setName] = useState("");
  const [logo, setLogo] = useState("");
  const [download, setDownload] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetchAppSettings(true).then((s) => {
      setName(s.app_name);
      setLogo(s.app_logo_url);
      setDownload(s.download_url);
    });
  }, []);

  const save = async () => {
    if (!supabase) return;
    const clean = name.trim();
    if (clean.length < 2 || clean.length > 30) return setMsg("Le nom doit faire entre 2 et 30 caractères");
    if (download.trim() && !/^https:\/\/\S+$/.test(download.trim())) return setMsg("Le lien de téléchargement doit commencer par https://");
    setBusy(true);
    const { error } = await supabase.from("app_settings").upsert(
      [
        { key: "app_name", value: clean },
        { key: "app_logo_url", value: logo },
        { key: "download_url", value: download.trim() },
      ],
      { onConflict: "key" },
    );
    setBusy(false);
    if (error) return setMsg(errorMessage(error));
    await fetchAppSettings(true);
    setMsg("Réglages enregistrés : le nouveau nom s'affiche partout");
  };

  return (
    <section className="flex flex-col gap-5">
      {msg && <p className="rounded-xl bg-green/15 p-3 text-sm font-medium text-navy">{msg}</p>}
      <div className="flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-line">
        <div>
          <p className="mb-1.5 text-sm font-bold">Nom de l'application</p>
          <input className={field} maxLength={30} value={name} onChange={(e) => setName(e.target.value)} />
          <p className="mt-1 text-xs text-navy/50">Affiché dans l'en-tête, l'onboarding, les pages et l'onglet du navigateur.</p>
        </div>
        <ImageUploader label="Logo (facultatif)" value={logo || null} onChange={(url) => setLogo(url ?? "")} />
        <div>
          <p className="mb-1.5 text-sm font-bold">Lien de téléchargement (facultatif)</p>
          <input className={field} placeholder="https://…" value={download} onChange={(e) => setDownload(e.target.value)} />
          <p className="mt-1 text-xs text-navy/50">Affiché sur l'onboarding seulement s'il est renseigné.</p>
        </div>
        <button onClick={save} disabled={busy} className="self-start rounded-xl bg-brand px-5 py-3 font-semibold text-white disabled:opacity-50">
          {busy ? "Enregistrement…" : "Enregistrer"}
        </button>
      </div>
    </section>
  );
}
