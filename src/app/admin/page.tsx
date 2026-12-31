"use client";

import { useEffect, useState, type FormEvent } from "react";
import ImageUploader from "@/components/ImageUploader";
import AdminPartners from "@/components/AdminPartners";
import AdminGeneral from "@/components/AdminGeneral";
import { errorMessage } from "@/lib/errors";
import { fetchOnboarding, type OnboardingScreen } from "@/lib/onboarding";
import { fetchNews, type NewsItem } from "@/lib/news";
import { fetchPages, type PageInfo } from "@/lib/pages";
import { supabase } from "@/lib/supabase";

const field = "w-full rounded-xl border border-line bg-white p-3 outline-none focus:border-brand";
const button = "rounded-xl bg-brand px-5 py-3 font-semibold text-white disabled:opacity-50";

type Tab = "pages" | "onboarding" | "news" | "vedettes" | "partenaires" | "general";
type Draft = { title: string; body: string; image_url: string; link_url: string };
const EMPTY_DRAFT: Draft = { title: "", body: "", image_url: "", link_url: "" };

export default function Admin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const [tab, setTab] = useState<Tab>("news");
  const [pages, setPages] = useState<PageInfo[]>([]);
  const [screens, setScreens] = useState<OnboardingScreen[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [msg, setMsg] = useState("");

  const loadNews = async () => setNews(await fetchNews(true));

  const [catalog, setCatalog] = useState<{ id: number; name: string; featured: boolean; active: boolean; price_fcfa: number }[]>([]);
  const loadCatalog = async () => {
    if (!supabase) return;
    const { data } = await supabase
      .from("products")
      .select("id,name,featured,active,price_fcfa")
      .order("featured", { ascending: false })
      .order("created_at", { ascending: false });
    setCatalog((data ?? []) as { id: number; name: string; featured: boolean; active: boolean; price_fcfa: number }[]);
  };
  const toggleFeatured = async (id: number, next: boolean) => {
    if (!supabase) return;
    const { error } = await supabase.from("products").update({ featured: next }).eq("id", id);
    if (error) return setMsg(errorMessage(error));
    setCatalog((list) => list.map((p) => (p.id === id ? { ...p, featured: next } : p)));
    setMsg(next ? "Produit mis en vedette" : "Produit retiré des vedettes");
  };

  const load = async () => {
    if (!supabase) {
      setMsg("Supabase non configuré");
      setIsAdmin(false);
      return;
    }
    const {
      data: { user },
    } = await supabase.auth.getUser();
    setSignedIn(!!user);
    if (!user) {
      setIsAdmin(false);
      return;
    }
    const { data } = await supabase.from("admins").select("user_id").eq("user_id", user.id).maybeSingle();
    setIsAdmin(!!data);
    if (data) {
      setScreens(await fetchOnboarding(true));
      setPages(await fetchPages());
      await loadNews();
      await loadCatalog();
    }
  };

  useEffect(() => {
    load();
  }, []);

  const signIn = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setMsg(errorMessage(error));
    else {
      setMsg("");
      await load();
    }
  };

  const signOut = async () => {
    await supabase?.auth.signOut();
    setScreens([]);
    setPages([]);
    setNews([]);
    await load();
  };

  const togglePage = async (p: PageInfo) => {
    if (!supabase) return;
    const next = !p.active;
    const { error } = await supabase
      .from("app_pages")
      .update({ active: next, updated_at: new Date().toISOString() })
      .eq("key", p.key);
    if (error) return setMsg(errorMessage(error));
    setPages((list) => list.map((x) => (x.key === p.key ? { ...x, active: next } : x)));
    setMsg(`${p.label} ${next ? "activée" : "désactivée"}`);
  };

  const update = (index: number, patch: Partial<OnboardingScreen>) =>
    setScreens((list) => list.map((s, i) => (i === index ? { ...s, ...patch } : s)));

  const save = async (s: OnboardingScreen) => {
    if (!supabase) return;
    const { error } = await supabase
      .from("onboarding_screens")
      .update({
        title: s.title,
        body: s.body,
        image_url: s.image_url || null,
        cta_label: s.cta_label,
        active: s.active,
        updated_at: new Date().toISOString(),
      })
      .eq("id", s.id);
    setMsg(error ? errorMessage(error) : `Écran ${s.position} enregistré`);
  };

  const addNews = async () => {
    if (!supabase) return;
    if (draft.title.trim().length < 3) return setMsg("Le titre doit faire 3 caractères minimum");
    const { error } = await supabase.from("news").insert({
      title: draft.title.trim(),
      body: draft.body.trim(),
      image_url: draft.image_url.trim() || null,
      link_url: draft.link_url.trim() || null,
      active: true,
    });
    if (error) return setMsg(errorMessage(error));
    setDraft(EMPTY_DRAFT);
    setMsg("Actualité ajoutée");
    await loadNews();
  };

  const updateNews = (index: number, patch: Partial<NewsItem>) =>
    setNews((list) => list.map((n, i) => (i === index ? { ...n, ...patch } : n)));

  const saveNews = async (n: NewsItem) => {
    if (!supabase) return;
    const { error } = await supabase
      .from("news")
      .update({
        title: n.title,
        body: n.body,
        image_url: n.image_url || null,
        link_url: n.link_url || null,
        active: n.active,
        position: n.position,
      })
      .eq("id", n.id);
    setMsg(error ? errorMessage(error) : "Actualité enregistrée");
  };

  const deleteNews = async (n: NewsItem) => {
    if (!supabase || !window.confirm(`Supprimer « ${n.title} » ?`)) return;
    const { error } = await supabase.from("news").delete().eq("id", n.id);
    if (error) return setMsg(errorMessage(error));
    setMsg("Actualité supprimée");
    await loadNews();
  };

  if (isAdmin === null) return <main className="p-6 text-navy/60">Chargement…</main>;

  if (!isAdmin) {
    return (
      <main className="mx-auto max-w-sm p-6">
        <h1 className="mb-6 text-2xl font-extrabold text-brand">Administration MARKET</h1>
        <form onSubmit={signIn} className="flex flex-col gap-3">
          <input className={field} type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input className={field} type="password" placeholder="Mot de passe" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button className={button}>Se connecter</button>
        </form>
        {signedIn && <p className="mt-4 text-red-600">Ce compte n'est pas administrateur.</p>}
        {msg && <p className="mt-4 text-red-600">{msg}</p>}
      </main>
    );
  }

  const TABS: { key: Tab; label: string }[] = [
    { key: "news", label: "Actualités" },
    { key: "pages", label: "Pages" },
    { key: "onboarding", label: "Onboarding" },
    { key: "vedettes", label: "Vedettes" },
    { key: "partenaires", label: "Partenaires" },
    { key: "general", label: "Général" },
  ];

  return (
    <main className="mx-auto max-w-2xl p-4">
      <header className="mb-6 flex items-center justify-between rounded-2xl bg-sky-gradient p-5 text-white shadow-lg">
        <h1 className="text-xl font-extrabold">Admin MARKET</h1>
        <button onClick={signOut} className="rounded-full bg-white/20 px-4 py-1.5 text-sm">
          Se déconnecter
        </button>
      </header>

      <div className="mb-5 grid grid-cols-3 gap-1.5 rounded-2xl sm:grid-cols-6 bg-white p-1.5 shadow-sm ring-1 ring-line">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-xl py-2.5 text-sm font-bold transition ${tab === t.key ? "bg-brand text-white shadow-md shadow-brand/30" : "text-navy/60"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {msg && <p className="mb-4 rounded-xl bg-green/15 p-3 text-sm font-medium text-navy">{msg}</p>}

      {tab === "news" && (
        <section className="flex flex-col gap-5">
          <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-line">
            <h2 className="mb-1 font-bold text-brand">Nouvelle actualité</h2>
            <p className="mb-4 text-xs text-navy/50">Affichée en carrousel vertical sur l'accueil du catalogue.</p>
            <div className="flex flex-col gap-3">
              <input className={field} placeholder="Titre" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
              <textarea className={field} rows={2} placeholder="Texte (facultatif)" value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} />
              <ImageUploader label="Image (facultatif)" value={draft.image_url || null} onChange={(url) => setDraft({ ...draft, image_url: url ?? "" })} />
              <input className={field} placeholder="Lien « En savoir plus » (facultatif)" value={draft.link_url} onChange={(e) => setDraft({ ...draft, link_url: e.target.value })} />
              <button onClick={addNews} className={`${button} self-start`}>Ajouter l'actualité</button>
            </div>
          </div>

          {news.map((n, i) => (
            <div key={n.id} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-line">
              <div className="mb-3 flex items-center justify-between">
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${n.active ? "bg-green/15 text-navy" : "bg-line text-navy/50"}`}>
                  {n.active ? "Affichée" : "Masquée"}
                </span>
                <button onClick={() => deleteNews(n)} className="text-sm font-bold text-rose">Supprimer</button>
              </div>
              <div className="flex flex-col gap-3">
                <input className={field} value={n.title} onChange={(e) => updateNews(i, { title: e.target.value })} />
                <textarea className={field} rows={2} value={n.body} onChange={(e) => updateNews(i, { body: e.target.value })} />
                <ImageUploader label="Image" value={n.image_url} onChange={(url) => updateNews(i, { image_url: url })} />
                <input className={field} placeholder="Lien" value={n.link_url ?? ""} onChange={(e) => updateNews(i, { link_url: e.target.value })} />
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" className="accent-brand" checked={n.active} onChange={(e) => updateNews(i, { active: e.target.checked })} />
                    Afficher
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    Ordre
                    <input type="number" className="w-20 rounded-lg border border-line p-2" value={n.position} onChange={(e) => updateNews(i, { position: Number(e.target.value) || 0 })} />
                  </label>
                </div>
                <button onClick={() => saveNews(n)} className={`${button} self-start`}>Enregistrer</button>
              </div>
            </div>
          ))}
          {news.length === 0 && <p className="text-sm text-navy/50">Aucune actualité pour le moment.</p>}
        </section>
      )}

      {tab === "partenaires" && <AdminPartners />}
      {tab === "general" && <AdminGeneral />}

      {tab === "vedettes" && (
        <section className="flex flex-col gap-3">
          <p className="text-sm text-navy/60">Choisis les produits affichés en vedette sur l'accueil. Si aucun n'est choisi, les plus récents sont affichés.</p>
          {catalog.map((p) => (
            <div key={p.id} className="flex items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-line">
              <div className="min-w-0">
                <p className="truncate font-bold">{p.name}</p>
                <p className="text-xs text-navy/50">{p.active ? "Publié" : "Masqué"} · {p.price_fcfa.toLocaleString("fr-FR")} FCFA</p>
              </div>
              <button
                onClick={() => toggleFeatured(p.id, !p.featured)}
                aria-label={p.featured ? "Retirer des vedettes" : "Mettre en vedette"}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-extrabold transition ${p.featured ? "bg-gradient-to-r from-gold to-rose text-white shadow-md" : "bg-surface text-navy"}`}
              >
                {p.featured ? "★ En vedette" : "Mettre en vedette"}
              </button>
            </div>
          ))}
          {catalog.length === 0 && <p className="text-sm text-navy/50">Aucun produit pour le moment.</p>}
        </section>
      )}

      {tab === "pages" && (
        <section className="flex flex-col gap-3">
          <p className="text-sm text-navy/60">Désactive une page : les visiteurs voient un message « indisponible ».</p>
          {pages.map((p) => (
            <div key={p.key} className="flex items-center justify-between rounded-2xl bg-white p-4 shadow-sm ring-1 ring-line">
              <div>
                <p className="font-bold">{p.label}</p>
                <p className="text-xs text-navy/50">{p.path}</p>
              </div>
              <button
                onClick={() => togglePage(p)}
                aria-label={`${p.active ? "Désactiver" : "Activer"} ${p.label}`}
                className={`relative h-7 w-12 rounded-full transition ${p.active ? "bg-green" : "bg-line"}`}
              >
                <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition ${p.active ? "left-[22px]" : "left-0.5"}`} />
              </button>
            </div>
          ))}
        </section>
      )}

      {tab === "onboarding" && (
        <section className="flex flex-col gap-5">
          {screens.map((s, i) => (
            <div key={s.id} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-line">
              <h2 className="mb-4 font-bold text-brand">Écran {s.position}</h2>
              <div className="flex flex-col gap-3">
                <input className={field} placeholder="Titre" value={s.title} onChange={(e) => update(i, { title: e.target.value })} />
                <textarea className={field} rows={3} placeholder="Texte" value={s.body} onChange={(e) => update(i, { body: e.target.value })} />
                <ImageUploader label="Image (facultatif)" value={s.image_url} onChange={(url) => update(i, { image_url: url })} />
                <input className={field} placeholder="Texte du bouton" value={s.cta_label} onChange={(e) => update(i, { cta_label: e.target.value })} />
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" className="accent-brand" checked={s.active} onChange={(e) => update(i, { active: e.target.checked })} />
                  Afficher cet écran
                </label>
                <button onClick={() => save(s)} className={`${button} self-start`}>Enregistrer</button>
              </div>
            </div>
          ))}
        </section>
      )}
    </main>
  );
}
