"use client";

import { useEffect, useState } from "react";
import { trackClick } from "@/lib/affiliate";
import { fetchNews, type NewsItem } from "@/lib/news";

const SLIDE_MS = 4200;
const SLIDE_REM = 6;

export default function NewsCarousel() {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    fetchNews().then(setItems).catch(() => setItems([]));
  }, []);

  useEffect(() => {
    if (items.length < 2 || paused) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % items.length), SLIDE_MS);
    return () => clearInterval(t);
  }, [items.length, paused]);

  if (items.length === 0) {
    return (
      <div className="flex h-24 items-center">
        <p className="text-3xl font-extrabold leading-tight tracking-tight">
          Le marché qui<br />voyage pour toi.
        </p>
      </div>
    );
  }

  return (
    <div
      className="relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
    >
      <div className="h-24 overflow-hidden">
        <div className="transition-transform duration-700 ease-out" style={{ transform: `translateY(-${index * SLIDE_REM}rem)` }}>
          {items.map((item) => {
            const partner = item.affiliate_link_id !== null;
            const href = item.affiliate_links?.url ?? item.link_url;
            return (
              <div key={item.id} className="flex h-24 items-center gap-4">
                {item.image_url && (
                  <img src={item.image_url} alt="" className="h-20 w-20 shrink-0 rounded-2xl object-cover ring-2 ring-white/40" />
                )}
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-white/70">
                    {partner ? "Produit partenaire" : "Actualité"}
                  </p>
                  <p className="mt-1 line-clamp-1 text-xl font-extrabold leading-tight">{item.title}</p>
                  {item.body && <p className="mt-1 line-clamp-2 text-sm leading-snug text-white/85">{item.body}</p>}
                  {href && (
                    <a
                      href={href}
                      target="_blank"
                      rel={partner ? "sponsored noopener noreferrer" : "noopener noreferrer"}
                      onClick={() => partner && item.affiliate_link_id && trackClick(item.affiliate_link_id)}
                      className="mt-1.5 inline-block text-xs font-bold text-gold"
                    >
                      {partner ? "Voir le produit →" : "En savoir plus →"}
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {items.length > 1 && (
        <div className="mt-2 flex justify-center gap-1.5">
          {items.map((item, i) => (
            <button
              key={item.id}
              onClick={() => setIndex(i)}
              aria-label={`Actualité ${i + 1}`}
              className={`h-1.5 rounded-full transition-all duration-500 ${i === index ? "w-6 bg-white" : "w-1.5 bg-white/40"}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
