"use client";

import { useMemo, useState } from "react";
import { flag, type Country } from "@/lib/countries";

export default function CountrySelect({
  countries,
  value,
  onChange,
}: {
  countries: Country[];
  value: string;
  onChange: (code: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const current = countries.find((c) => c.code === value);

  const list = useMemo(
    () => countries.filter((c) => c.name.toLowerCase().includes(query.trim().toLowerCase())),
    [countries, query],
  );

  const pick = (code: string) => {
    onChange(code);
    setOpen(false);
    setQuery("");
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-between rounded-2xl border border-line bg-white px-4 py-3.5 text-left transition focus:border-brand focus:ring-4 focus:ring-brand/15"
      >
        {current ? (
          <span className="flex items-center gap-3">
            <span className="text-2xl">{flag(current.code)}</span>
            <span className="font-semibold">{current.name}</span>
          </span>
        ) : (
          <span className="text-navy/40">Choisir ton pays</span>
        )}
        <span className="text-navy/40">▾</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end bg-navy/40 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <div className="w-full rounded-t-3xl bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-line" />
            <input
              autoFocus
              placeholder="Rechercher un pays"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="mb-3 w-full rounded-2xl bg-surface px-4 py-3 outline-none focus:ring-4 focus:ring-brand/15"
            />
            <ul className="max-h-[55vh] overflow-y-auto">
              {list.map((c) => (
                <li key={c.code}>
                  <button
                    type="button"
                    onClick={() => pick(c.code)}
                    className={`flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left transition ${
                      c.code === value ? "bg-brand/10 text-brand" : "hover:bg-surface"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <span className="text-2xl">{flag(c.code)}</span>
                      <span className="font-semibold">{c.name}</span>
                    </span>
                    <span className="text-sm text-navy/50">{c.dial_code}</span>
                  </button>
                </li>
              ))}
              {list.length === 0 && <li className="p-4 text-center text-navy/50">Aucun pays trouvé</li>}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
