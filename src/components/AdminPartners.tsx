"use client";

import { useEffect, useState } from "react";
import ImageUploader from "@/components/ImageUploader";
import { fetchAffiliateLinks, type AffiliateLink } from "@/lib/affiliate";
import { errorMessage } from "@/lib/errors";
import { supabase } from "@/lib/supabase";

const field = "w-full rounded-xl border border-line bg-white p-3 outline-none focus:border-brand";
const button = "rounded-xl bg-brand px-5 py-3 font-semibold text-white disabled:opacity-50";

type Draft = { platform: string; title: string; description: string; price_label: string; url: string; image_url: string | null };
const EMPTY: Draft = { platform: "", title: "", description: "", price_label: "", url: "", image_url: null };

export default function AdminPartners() {
  const [links, setLinks] = useState<AffiliateLink[]>([]);
  const [clicks, setClicks] = useState<Record<number, number>>({});
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [msg, setMsg] = useState("");

  const load = async () => {
    if (!supabase) return;
    const { data: all } = await supabase.from("affiliate_links").select("*").order("position").order("created_at", { ascending: false });
    setLinks((all ?? []) as AffiliateLink[]);
    const { data: c } = await supabase.from("affiliate_clicks").select("link_id");
    const counts: Record<number, number> = {};
    (c ?? []).forEach((row: { link_id: number }) => (counts[row.link_id] = (counts[row.link_id] ?? 0) + 1));
    setClicks(counts);
  };

  useEffect(() => {
    load().catch((e) => setMsg(errorMessage(e)));
  }, []);

  const add = async () => {
    if (!supabase) return;
    if (draft.platform.trim().length < 2) return setMsg("Indique la plateforme (ex : Alibaba, 1688, Pinduoduo)");
    if (draft.title.trim().length < 3) return setMsg("Titre : 3 caractères minimum");
    if (!/^https:\/\/\S+$/.test(draft.url.trim())) return setMsg("Le lien doit commencer par https://");
    const { error } = await supabase.from("affiliate_links").insert({
      platform: draft.platform.trim(),
      title: draft.title.trim(),
      description: draft.description.trim() || null,
      price_label: draft.price_label.trim() || null,
      url: draft.url.trim(),
      image_url: draft.image_url,
      active: true,
    });
    if (error) return setMsg(errorMessage(error));
    setDraft(EMPTY);
    setMsg("Lien partenaire ajouté");
    await load();
  };

  const toggle = async (l: AffiliateLink) => {
    if (!supabase) return;
    const { error } = await supabase.from("affiliate_links").update({ active: !l.active }).eq("id", l.id);
    if (error) return setMsg(errorMessage(error));
    await load();
  };

  const remove = async (l: AffiliateLink) => {
    if (!supabase || !window.confirm(`Supprimer « ${l.title} » ?`)) return;
    const { error } = await supabase.from("affiliate_links").delete().eq("id", l.id);
    if (error) return setMsg(errorMessage(error));
    setMsg("Lien supprimé");
    await load();
  };

  return (
    <section className="flex flex-col gap-5">
      {msg && <p className="rounded-xl bg-green/15 p-3 text-sm font-medium text-navy">{msg}</p>}

      <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-line">
        <h2 className="mb-1 font-bold text-brand">Nouveau produit partenaire</h2>
        <p className="mb-4 text-xs text-navy/50">Colle ici ton lien d'affiliation complet. Les clients le voient dans Précom.</p>
        <div className="flex flex-col gap-3">
          <input className={field} placeholder="Plateforme (ex : Alibaba)" value={draft.platform} onChange={(e) => setDraft({ ...draft, platform: e.target.value })} />
          <input className={field} placeholder="Titre du produit" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
          <textarea className={field} rows={2} placeholder="Description (facultatif)" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
          <input className={field} placeholder="Prix indicatif (ex : ≈ 12 000 FCFA)" value={draft.price_label} onChange={(e) => setDraft({ ...draft, price_label: e.target.value })} />
          <input className={field} placeholder="Lien d'affiliation (https://…)" value={draft.url} onChange={(e) => setDraft({ ...draft, url: e.target.value })} />
          <ImageUploader label="Photo (facultatif)" value={draft.image_url} onChange={(url) => setDraft({ ...draft, image_url: url })} />
          <button onClick={add} className={`${button} self-start`}>Ajouter le lien</button>
        </div>
      </div>

      {links.map((l) => (
        <div key={l.id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-line">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-navy/45">{l.platform}</p>
              <p className="truncate font-bold">{l.title}</p>
              <p className="mt-1 text-xs text-navy/55">{clicks[l.id] ?? 0} clic(s) · {l.active ? "Affiché" : "Masqué"}</p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-2 text-sm font-bold">
              <button onClick={() => toggle(l)} className="text-brand">{l.active ? "Masquer" : "Afficher"}</button>
              <button onClick={() => remove(l)} className="text-rose">Supprimer</button>
            </div>
          </div>
        </div>
      ))}
      {links.length === 0 && <p className="text-sm text-navy/50">Aucun produit partenaire pour le moment.</p>}
    </section>
  );
}
