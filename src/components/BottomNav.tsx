"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { fetchPageStatus, pageKeyForPath } from "@/lib/pages";

const icon = (d: ReactNode) => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    {d}
  </svg>
);

const ITEMS = [
  {
    href: "/dashboard",
    label: "Accueil",
    icon: icon(<><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></>),
  },
  {
    href: "/dashboard/publier",
    label: "Publier",
    icon: icon(<><path d="M3 11v2a1 1 0 0 0 1 1h3l5 4V6L7 10H4a1 1 0 0 0-1 1z" /><path d="M16 9a4 4 0 0 1 0 6" /></>),
  },
  {
    href: "/dashboard/precommandes",
    label: "Précom",
    icon: icon(<><path d="M5 8h14l-1 12H6z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>),
  },
  {
    href: "/dashboard/profil",
    label: "Profil",
    icon: icon(<><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>),
  },
  {
    href: "/dashboard/gains",
    label: "Gains",
    icon: icon(<><circle cx="12" cy="12" r="8" /><path d="M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1.2 0-2.2-.6-2.6-1.6M12 6v2m0 8v2" /></>),
  },
];

export default function BottomNav() {
  const path = usePathname();
  const [enabled, setEnabled] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetchPageStatus().then(setEnabled).catch(() => setEnabled({}));
  }, []);

  const items = ITEMS.filter((item) => {
    const key = pageKeyForPath(item.href);
    return !key || enabled[key] !== false;
  });

  return (
    <nav className="fixed inset-x-0 bottom-4 z-40 mx-auto w-[calc(100%-2rem)] max-w-sm rounded-full bg-sky-gradient p-1.5 shadow-2xl shadow-brand/40 ring-1 ring-white/25">
      <ul className="grid gap-1" style={{ gridTemplateColumns: `repeat(${items.length || 1}, minmax(0, 1fr))` }}>
        {items.map((item) => {
          const active = path === item.href || (item.href !== "/dashboard" && path.startsWith(item.href + "/"));
          return (
            <li key={item.href}>
              <a
                href={item.href}
                className={`flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold transition ${
                  active ? "bg-white text-brand shadow-lg" : "text-white/75 hover:text-white"
                }`}
              >
                {item.icon}
                {item.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
