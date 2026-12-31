"use client";

import { useMemo, useState } from "react";
import { inputClass } from "@/components/Field";

export type Option = { value: string; label: string; meta?: string; icon?: string };

export default function SearchSheet({
  title,
  options,
  value,
  onChange,
  placeholder,
  emptyText = "Aucun résultat",
  disabled,
  error,
}: {
  title: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  emptyText?: string;
  disabled?: boolean;
  error?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const current = options.find((o) => o.value === value);

  const list = useMemo(
    () => options.filter((o) => o.label.toLowerCase().includes(query.trim().toLowerCase())),
    [options, query],
  );

  const close = () => {
    setOpen(false);
    setQuery("");
  };

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(true)}
        className={`${inputClass(error)} flex items-center justify-between text-left disabled:opacity-50`}
      >
        <span className="flex min-w-0 items-center gap-3">
          {current ? (
            <>
              {current.icon && <span className="text-2xl">{current.icon}</span>}
              <span className="truncate font-semibold">{current.label}</span>
            </>
          ) : (
            <span className="text-navy/40">{placeholder}</span>
          )}
        </span>
        <span className="text-navy/40">▾</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end bg-navy/40 backdrop-blur-sm" onClick={close}>
          <div className="w-full rounded-t-3xl bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-line" />
            <p className="mb-3 text-lg font-extrabold">{title}</p>
            <input
              autoFocus
              placeholder="Rechercher"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="mb-3 w-full rounded-2xl bg-surface px-4 py-3 outline-none focus:ring-4 focus:ring-brand/15"
            />
            <ul className="max-h-[55dvh] overflow-y-auto">
              {list.map((o) => {
                const selected = o.value === value;
                return (
                  <li key={o.value}>
                    <button
                      type="button"
                      onClick={() => {
                        onChange(o.value);
                        close();
                      }}
                      className={`flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left transition ${
                        selected ? "bg-brand/10 text-brand" : "hover:bg-surface"
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        {o.icon && <span className="text-2xl">{o.icon}</span>}
                        <span className="font-semibold">{o.label}</span>
                      </span>
                      <span className="flex items-center gap-3 text-sm text-navy/50">
                        {o.meta}
                        {selected && <span className="font-bold text-brand">✓</span>}
                      </span>
                    </button>
                  </li>
                );
              })}
              {list.length === 0 && <li className="p-4 text-center text-navy/50">{emptyText}</li>}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
