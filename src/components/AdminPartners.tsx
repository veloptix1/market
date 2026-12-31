"use client";

import { useEffect, useState } from "react";
import ImageUploader from "@/components/ImageUploader";
import { promoActive, type AffiliateLink } from "@/lib/affiliate";
import { errorMessage } from "@/lib/errors";
import { fetchCategories, type Category } from "@/lib/products";
import { supabase } from "@/lib/supabase";

const field = "w-full rounded-xl border border-line bg-white p-3 outline-none focus:border-brand";
const button = "rounded-xl bg-brand px-5 py-3 font-semibold text-white disabled:opacity-50";

type Draft = {
  platform: string;
  title: string;
  description: string;
  price_label: string;
  url: string;
  image_url: string | null;
  category_id: string;
  show_in_catalog: boolean;
  catalog_position: string;
  promo_label: string;
  promo_ends_at: string;
};

const EMPTY: Draft = {
  platform: "", title: "", description: "", price_label: "", url: "", image_url: null,
  category_id: "", show_in_catalog: false, catalog_position: "0", promo_label: "", promo_ends_at: "",
};

const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export default function AdminPartners() {
  const [links, setLinks] = useState<AffiliateLink[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [clicks, setClicks] = useState<Record<number, number>>({});
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    if (!supabase) return;
    const { data } = await supabase.from("affiliate_links").select("*").order("catalog_position").order("created_at", { ascending: false });
    setLinks((data ?? []) as AffiliateLink[]);
    const { data: c } = await supabase.from("affiliate_clicks").select("link_id");
    const counts: Record<number, number> = {};
    (c ?? []).forEach((row: { link_id: number }) => (counts[row.link_id] = (counts[row.link_id] ?? 0) + 1));
    setClicks(counts);
  };

  useEffect(() => {
    load().catch((e) => setMsg(errorMessage(e)));
    fetchCategories().then(setCategories).catch(() => setCategories([]));
  }, []);

  const payload = (d: Draft) => ({
    platform: d.platform.trim(),
    title: d.title.trim(),
    description: d.description.trim() || null,
    price_label: d.price_label.trim() || null,
    url: d.url.trim(),
    image_url: d.image_url,
    category_id: d.category_id ? Number(d.category_id) : null,
    show_in_catalog: d.show_in_catalog,
    catalog_position: Number(d.catalog_position) || 0,
    promo_label: d.promo_label.trim() || null,
    promo_ends_at: d.promo_ends_at ? new Date(d.promo_ends_at).toISOString() : null,
  });

  const save = async () => {
    if (!supabase) return;
    if (draft.platform.trim().length < 2) return setMsg("Indique la plateforme (ex : Alibaba, 1688, Pinduoduo)");
    if (draft.title.trim().length < 3) return setMsg("Titre : 3 caractères minimum");
    if (!/^https:\/\/\S+$/.test(draft.url.trim())) return setMsg("Le lien doit commencer par https://");
    if (draft.promo_ends_at && new Date(draft.promo_ends_at) <= new Date()) return setMsg("La fin de la promo doit être dans le futur");
    if (draft.promo_label.trim() && !draft.promo_ends_at && false) return;

    setBusy(true);
    const row = payload(draft);
    const { error } = editingId
      ? await supabase.from("affiliate_links").update(row).eq("id", editingId)
      : await supabase.from("affiliate_links").insert({ ...row, active: true });
    setBusy(false);
    if (error) return setMsg(errorMessage(error));
    setMsg(editingId ? "Produit partenaire modifié" : "Produit partenaire ajouté");
    setDraft(EMPTY);
    setEditingId(null);
    await load();
  };

  const startEdit = (l: AffiliateLink) => {
    setEditingId(l.id);
    setDraft({
      platform: l.platform,
      title: l.title,
      description: l.description ?? "",
      price_label: l.price_label ?? "",
      url: l.url,
      image_url: l.image_url,
      category_id: l.category_id ? String(l.category_id) : "",
      show_in_catalog: l.show_in_catalog,
      catalog_position: String(l.catalog_position),
      promo_label: l.promo_label ?? "",
      promo_ends_at: l.promo_ends_at ? toLocalInput(l.promo_ends_at) : "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraft(EMPTY);
  };

  const update = async (l: AffiliateLink, patch: Record<string, unknown>, ok: string) => {
    if (!supabase) return;
    const { error } = await supabase.from("affiliate_links").update(patch).eq("id", l.id);
    if (error) return setMsg(errorMessage(error));
    setMsg(ok);
    await load();
  };

  const addToNews = async (l: AffiliateLink) => {
    if (!supabase) return;
    const { error } = await supabase.from("news").insert({
      title: l.title,
      body: l.description ?? "",
      image_url: l.image_url,
      affiliate_link_id: l.id,
      active: true,
    });
    if (error) return setMsg(errorMessage(error));
    setMsg("Ajouté aux actualités : tu peux le modifier dans l'onglet Actualités");
  };

  const remove = async (l: AffiliateLink) => {
    if (!supabase || !window.confirm(`Supprimer « ${l.title} » ?`)) return;
    const { error } = await supabase.from("affiliate_links").delete().eq("id", l.id);
    if (error) return setMsg(errorMessage(error));
    setMsg("Produit partenaire supprimé");
    await load();
  };

  const Toggle = ({ on, onChange, label, sub }: { on: boolean; onChange: (v: boolean) => void; label: string; sub: string }) => (
    <button type="button" onClick={() => onChange(!on)} className="flex w-full items-center justify-between gap-4 rounded-xl bg-surface p-3 text-left">
      <span>
        <span className="block text-sm font-bold">{label}</span>
        <span className="block text-xs text-navy/55">{sub}</span>
      </span>
      <span className={`relative h-6 w-11 shrink-0 rounded-full transition ${on ? "bg-green" : "bg-line"}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${on ? "left-[22px]" : "left-0.5"}`} />
      </span>
    </button>
  );

  return (
    <section className="flex flex-col gap-5">
      {msg && <p className="rounded-xl bg-green/15 p-3 text-sm font-medium text-navy">{msg}</p>}

      <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-line">
        <h2 className="mb-1 font-bold text-brand">{editingId ? "Modifier le produit partenaire" : "Nouveau produit partenaire"}</h2>
        <p className="mb-4 text-xs text-navy/50">Dans Précom, tous les produits actifs sont visibles. Ci-dessous, tu choisis où il apparaît en plus.</p>

        <div className="flex flex-col gap-3">
          <p className="text-xs font-bold uppercase tracking-wider text-navy/45">Informations</p>
          <input className={field} placeholder="Plateforme (ex : Alibaba)" value={draft.platform} onChange={(e) => setDraft({ ...draft, platform: e.target.value })} />
          <input className={field} placeholder="Titre du produit" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
          <textarea className={field} rows={2} placeholder="Description (facultatif)" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
          <input className={field} placeholder="Prix indicatif (ex : ≈ 12 000 FCFA)" value={draft.price_label} onChange={(e) => setDraft({ ...draft, price_label: e.target.value })} />
          <input className={field} placeholder="Lien d'affiliation (https://…)" value={draft.url} onChange={(e) => setDraft({ ...draft, url: e.target.value })} />
          <ImageUploader label="Photo (facultatif)" value={draft.image_url} onChange={(url) => setDraft({ ...draft, image_url: url })} />

          <p className="mt-2 text-xs font-bold uppercase tracking-wider text-navy/45">Catalogue</p>
          <Toggle
            on={draft.show_in_catalog}
            onChange={(v) => setDraft({ ...draft, show_in_catalog: v })}
            label="Afficher dans le catalogue"
            sub="Le produit apparaît dans la grille, avec le badge Partenaire"
          />
          {draft.show_in_catalog && (
            <div className="grid grid-cols-2 gap-3">
              <select className={field} value={draft.category_id} onChange={(e) => setDraft({ ...draft, category_id: e.target.value })}>
                <option value="">Sans catégorie</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <input className={field} inputMode="numeric" placeholder="Position (0 = premier)" value={draft.catalog_position} onChange={(e) => setDraft({ ...draft, catalog_position: e.target.value.replace(/\D/g, "") })} />
            </div>
          )}

          <p className="mt-2 text-xs font-bold uppercase tracking-wider text-navy/45">Promotion</p>
          <input className={field} placeholder="Badge promo (ex : -30 %)" value={draft.promo_label} onChange={(e) => setDraft({ ...draft, promo_label: e.target.value })} />
          <label className="flex flex-col gap-1 text-xs font-semibold text-navy/60">
            Fin de la promo (facultatif, sans date = permanente)
            <input type="datetime-local" className={field} value={draft.promo_ends_at} onChange={(e) => setDraft({ ...draft, promo_ends_at: e.target.value })} />
          </label>
          <p className="text-xs text-navy/50">Le badge est un affichage : il doit correspondre au prix réel affiché par la plateforme.</p>

          <div className="mt-2 flex gap-2">
            <button onClick={save} disabled={busy} className={`${button} flex-1`}>
              {busy ? "Enregistrement…" : editingId ? "Enregistrer" : "Ajouter"}
            </button>
            {editingId && (
              <button onClick={cancelEdit} className="rounded-xl bg-surface px-5 py-3 font-semibold text-navy">Annuler</button>
            )}
          </div>
        </div>
      </div>

      {links.map((l) => (
        <div key={l.id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-line">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-navy/45">{l.platform}</p>
              <p className="truncate font-bold">{l.title}</p>
              <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-bold">
                <span className={`rounded-full px-2 py-0.5 ${l.active ? "bg-green/20 text-navy" : "bg-line text-navy/50"}`}>{l.active ? "Précom : visible" : "Masqué"}</span>
                {l.show_in_catalog && <span className="rounded-full bg-gold/25 px-2 py-0.5 text-navy">Catalogue #{l.catalog_position}</span>}
                {promoActive(l) && <span className="rounded-full bg-rose/15 px-2 py-0.5 text-rose">Promo {l.promo_label}</span>}
                <span className="rounded-full bg-surface px-2 py-0.5 text-navy/60">{clicks[l.id] ?? 0} clic(s)</span>
              </div>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-sm font-bold">
            <button onClick={() => startEdit(l)} className="rounded-xl bg-brand/10 py-2 text-brand">Modifier</button>
            <button onClick={() => addToNews(l)} className="rounded-xl bg-gold/20 py-2 text-navy">Ajouter aux actualités</button>
            <button onClick={() => update(l, { show_in_catalog: !l.show_in_catalog }, l.show_in_catalog ? "Retiré du catalogue" : "Ajouté au catalogue")} className="rounded-xl bg-surface py-2 text-navy">
              {l.show_in_catalog ? "Retirer du catalogue" : "Mettre au catalogue"}
            </button>
            <button onClick={() => update(l, { active: !l.active }, l.active ? "Masqué dans Précom" : "Visible dans Précom")} className="rounded-xl bg-surface py-2 text-navy">
              {l.active ? "Masquer" : "Afficher"}
            </button>
            <button onClick={() => remove(l)} className="col-span-2 rounded-xl bg-rose/10 py-2 text-rose">Supprimer</button>
          </div>
        </div>
      ))}
      {links.length === 0 && <p className="text-sm text-navy/50">Aucun produit partenaire pour le moment.</p>}
    </section>
  );
}
