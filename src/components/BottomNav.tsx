"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const icon = (d: ReactNode) => (
  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {d}
  </svg>
);

const ITEMS = [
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
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-12px_rgba(43,53,102,0.25)] backdrop-blur">
      <ul className="mx-auto grid max-w-3xl grid-cols-4">
        {ITEMS.map((item) => {
          const active = path === item.href;
          return (
            <li key={item.href}>
              <a
                href={item.href}
                className={`flex flex-col items-center gap-1 py-2.5 text-xs font-bold transition ${active ? "text-brand" : "text-navy/50"}`}
              >
                <span className={`flex h-9 w-16 items-center justify-center rounded-2xl transition ${active ? "bg-brand text-white shadow-md shadow-brand/30" : ""}`}>
                  {item.icon}
                </span>
                {item.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
