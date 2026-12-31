import type { ReactNode } from "react";

export function SettingsShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="animate-fade-up">
      <a href="/dashboard/profil" className="mb-5 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-brand shadow-sm ring-1 ring-line">
        ← Profil
      </a>
      <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
      {subtitle && <p className="mt-1 mb-6 text-sm text-navy/60">{subtitle}</p>}
      <div className="flex flex-col gap-4">{children}</div>
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-3xl bg-white p-5 shadow-md ring-1 ring-line ${className}`}>{children}</section>;
}

export function Banner({ kind, children }: { kind: "ok" | "err"; children: ReactNode }) {
  return (
    <div
      className={`animate-pop rounded-2xl p-4 text-sm font-semibold ${
        kind === "ok" ? "bg-green/15 text-navy" : "bg-rose/10 text-rose"
      }`}
    >
      {kind === "ok" ? "✓ " : "⚠ "}
      {children}
    </div>
  );
}

export function Avatar({ url, name, size = "h-16 w-16 text-2xl" }: { url: string | null; name: string; size?: string }) {
  return url ? (
    <img src={url} alt="" className={`${size} rounded-full object-cover ring-4 ring-white/40`} />
  ) : (
    <div className={`${size} flex items-center justify-center rounded-full bg-white font-extrabold text-brand ring-4 ring-white/40`}>
      {name.charAt(0).toUpperCase()}
    </div>
  );
}
