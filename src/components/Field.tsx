import type { ReactNode } from "react";

export const inputClass = (error?: string) =>
  `w-full rounded-2xl border bg-white px-4 py-3.5 outline-none transition focus:ring-4 ${
    error ? "border-rose focus:ring-rose/15" : "border-line focus:border-brand focus:ring-brand/15"
  }`;

export default function Field({
  label,
  error,
  hint,
  optional,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  children: ReactNode;
}) {
  return (
    <div>
      <span className="mb-1.5 flex items-center justify-between text-sm font-bold text-navy">
        {label}
        {optional ? (
          <span className="text-xs font-semibold text-navy/40">Facultatif</span>
        ) : (
          <span className="text-xs font-semibold text-rose">*</span>
        )}
      </span>
      {children}
      {error ? (
        <p className="mt-1.5 text-xs font-semibold text-rose">{error}</p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-navy/50">{hint}</p>
      )}
    </div>
  );
}
