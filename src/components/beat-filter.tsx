"use client";

import { useRef, useState } from "react";
import type { Beat } from "@/lib/types";
import { BeatCard } from "@/components/beat-card";
import { EmptyState } from "@/components/empty-state";
import { beatName, beatYear } from "@/lib/beat-text";
import { texte } from "@/content/texte";

const STEP = 24;
const t = texte.beats.filter;

type Sort = keyof typeof t.sortierung;

export function BeatFilter({ beats }: { beats: Beat[] }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("neu");
  const [year, setYear] = useState("");
  const [freeOnly, setFreeOnly] = useState(false);
  const [visible, setVisible] = useState(STEP);
  const list = useRef<HTMLUListElement>(null);

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const years = [...new Set(beats.map((b) => beatYear(b.publishedAt)))].filter(Boolean).sort().reverse();
  const filtered = beats.filter((b) => {
    const text = `${b.name ?? ""} ${b.title}`.toLowerCase();
    return (!freeOnly || b.free) && (!year || beatYear(b.publishedAt) === year) && words.every((w) => text.includes(w));
  });
  // `beats` kommt neueste zuerst an.
  if (sort === "alt") filtered.reverse();
  if (sort === "az") filtered.sort((a, b) => beatName(a).name.localeCompare(beatName(b).name, "de", { sensitivity: "base" }));
  const shown = filtered.slice(0, visible);

  /** Jede Filteränderung beginnt wieder bei der ersten Seite. */
  const change = <T,>(set: (value: T) => void, value: T) => {
    set(value);
    setVisible(STEP);
  };

  const more = () => {
    const next = visible + STEP;
    // Verschwindet der Knopf, wandert der Fokus zum ersten neuen Beat.
    if (next >= filtered.length) {
      window.requestAnimationFrame(() => list.current?.children[visible]?.querySelector<HTMLElement>("h3 a")?.focus());
    }
    setVisible(next);
  };

  return (
    <div>
      <div role="search" className="mb-4 grid grid-cols-2 items-end gap-3 lg:grid-cols-[minmax(0,1fr)_11rem_9rem_auto]">
        <div className="col-span-2 lg:col-span-1">
          <label htmlFor="beat-suche" className="label">
            {t.suche}
          </label>
          <input
            id="beat-suche"
            type="search"
            value={query}
            onChange={(e) => change(setQuery, e.target.value)}
            placeholder={t.suchePlatzhalter}
            className="field"
          />
        </div>
        <div className="min-w-0">
          <label htmlFor="beat-sortierung" className="label">
            {t.sortieren}
          </label>
          <select id="beat-sortierung" value={sort} onChange={(e) => change(setSort, e.target.value as Sort)} className="field">
            {Object.entries(t.sortierung).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="min-w-0">
          <label htmlFor="beat-jahr" className="label">
            {t.jahr}
          </label>
          <select id="beat-jahr" value={year} onChange={(e) => change(setYear, e.target.value)} className="field">
            <option value="">{t.alleJahre}</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
        <label className="col-span-2 flex min-h-12 items-center gap-2 lg:col-span-1">
          <input type="checkbox" checked={freeOnly} onChange={(e) => change(setFreeOnly, e.target.checked)} className="size-5" />
          {t.nurFree}
        </label>
      </div>
      <p className="mb-6 text-sm text-muted" aria-live="polite">
        {filtered.length} {t.von} {beats.length} Beats
        {shown.length < filtered.length ? ` · ${shown.length} ${t.angezeigt}` : ""}
      </p>
      {filtered.length === 0 ? (
        <EmptyState title={t.leerTitel} description={t.leerText} />
      ) : (
        <ul ref={list} className="grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((b) => (
            <li key={b.id} className="min-w-0">
              <BeatCard beat={b} />
            </li>
          ))}
        </ul>
      )}
      {shown.length < filtered.length ? (
        <div className="mt-10 flex justify-center">
          <button type="button" className="btn btn-ghost" onClick={more}>
            {t.mehrLaden}
          </button>
        </div>
      ) : null}
    </div>
  );
}
