import type { ReactNode } from "react";

export default function AuthShell({
  title,
  subtitle,
  progress,
  footer,
  children,
}: {
  title: string;
  subtitle?: string;
  progress?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-surface">
      <div className="relative overflow-hidden bg-sky-gradient px-5 pb-28 pt-6 text-white">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-10 h-56 w-56 rounded-full bg-gold/25 blur-3xl" />
        <div className="relative mx-auto max-w-md">
          <div className="flex items-center justify-between">
            <a href="/" className="text-sm font-semibold text-white/80">← Accueil</a>
            <span className="text-sm font-extrabold tracking-[0.25em]">MARKET</span>
          </div>
          <h1 className="mt-8 text-3xl font-extrabold leading-tight tracking-tight">{title}</h1>
          {subtitle && <p className="mt-2 text-white/85">{subtitle}</p>}
          {progress}
        </div>
      </div>

      <main className="relative z-10 mx-auto -mt-16 max-w-md px-5 pb-12">
        <div className="rounded-3xl bg-white p-6 shadow-2xl ring-1 ring-line">{children}</div>
        {footer && <div className="mt-6 text-center text-sm text-navy/70">{footer}</div>}
      </main>
    </div>
  );
}
