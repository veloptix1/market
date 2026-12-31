"use client";

import { useState } from "react";
import { errorMessage } from "@/lib/errors";
import { supabase } from "@/lib/supabase";

const MAX_SIZE = 5 * 1024 * 1024;

export default function ImageUploader({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string | null;
  onChange: (url: string | null) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = async (file: File | undefined) => {
    if (!file || !supabase) return;
    if (!file.type.startsWith("image/") || file.size > MAX_SIZE) {
      setError("Choisis une image de 5 Mo maximum");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const ext = ((file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "")) || "jpg";
      const path = `admin/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: upErr } = await supabase.storage.from("medias").upload(path, file, { contentType: file.type });
      if (upErr) throw upErr;
      onChange(supabase.storage.from("medias").getPublicUrl(path).data.publicUrl);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <p className="mb-1.5 text-sm font-bold">{label}</p>
      {value ? (
        <div className="relative overflow-hidden rounded-2xl ring-1 ring-line">
          <img src={value} alt="" className="h-40 w-full object-cover" />
          <button
            type="button"
            onClick={() => onChange(null)}
            className="absolute right-2 top-2 rounded-full bg-navy/80 px-3 py-1 text-xs font-bold text-white"
          >
            Retirer
          </button>
        </div>
      ) : (
        <label className="flex h-32 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-brand/30 text-brand transition hover:bg-brand/5">
          <span className="text-2xl">{busy ? "⏳" : "🖼"}</span>
          <span className="text-sm font-bold">{busy ? "Envoi en cours…" : "Choisir une image"}</span>
          <input type="file" accept="image/*" className="hidden" disabled={busy} onChange={(e) => pick(e.target.files?.[0])} />
        </label>
      )}
      {error && <p className="mt-1 text-xs font-semibold text-rose">{error}</p>}
    </div>
  );
}
