"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Beat } from "@/lib/types";
import { BeatCard } from "@/components/beat-card";
import { EmptyState } from "@/components/empty-state";
import { beatName, beatYear } from "@/lib/beat-text";
import { effects } from "@/lib/effects";
import { playback, useVideo } from "@/lib/playback";
import { reactive } from "@/lib/reactive";
import { texte } from "@/content/texte";

const STEP = 24;
const t = texte.beats.filter;

type Sort = keyof typeof t.sortierung;
type Filters = { query: string; sort: Sort; year: string; freeOnly: boolean };

/** Filter stehen in der Adresse: ?q=…&sort=…&jahr=…&free=1 */
function parse(search: string): Filters {
  const p = new URLSearchParams(search);
  const sort = p.get("sort") ?? "";
  return {
    query: p.get("q") ?? "",
    sort: Object.hasOwn(t.sortierung, sort) ? (sort as Sort) : "neu",
    year: p.get("jahr") ?? "",
    freeOnly: p.get("free") === "1",
  };
}

function serialize({ query, sort, year, freeOnly }: Filters): string {
  const p = new URLSearchParams();
  if (query) p.set("q", query);
  if (sort !== "neu") p.set("sort", sort);
  if (year) p.set("jahr", year);
  if (freeOnly) p.set("free", "1");
  return p.toString();
}

const pick = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)];

export function BeatFilter({ beats }: { beats: Beat[] }) {
  return (
    // Ohne JavaScript und im vorgerenderten HTML: die ungefilterte Liste.
    <Suspense fallback={<FilterView beats={beats} search="" />}>
      <FromUrl beats={beats} />
    </Suspense>
  );
}

function FromUrl({ beats }: { beats: Beat[] }) {
  return <FilterView beats={beats} search={useSearchParams().toString()} />;
}

function FilterView({ beats, search }: { beats: Beat[]; search: string }) {
  const [filters, setFilters] = useState(() => parse(search));
  const [seen, setSeen] = useState(search);
  /** Selbst geschriebene Adressen, die noch nicht zurückgemeldet sind. */
  const [own, setOwn] = useState<string[]>([]);
  const [visible, setVisible] = useState(STEP);
  const list = useRef<HTMLUListElement>(null);
  const video = useVideo();

  // Adresse von außen geändert (Link, Zurück): übernehmen.
  if (search !== seen) {
    setSeen(search);
    const at = own.indexOf(search);
    if (at >= 0) setOwn(own.slice(at + 1));
    else {
      setFilters(parse(search));
      setOwn([]);
      setVisible(STEP);
    }
  }

  const { query, sort, year, freeOnly } = filters;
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
  const apply = (next: Filters) => {
    const written = serialize(next);
    setFilters(next);
    setVisible(STEP);
    if (written === serialize(filters)) return;
    setOwn((all) => [...all, written]);
    window.history.replaceState(null, "", written ? `?${written}` : window.location.pathname);
  };
  const change = (patch: Partial<Filters>) => apply({ ...filters, ...patch });

  const playBeat = (index: number) => {
    const beat = filtered[index];
    if (!beat) return;
    if (index >= visible) setVisible(Math.ceil((index + 1) / STEP) * STEP);
    reactive.autoOn();
    playback.start(beat.youtubeId, beat.title);
    window.setTimeout(() => {
      list.current?.children[index]?.scrollIntoView({ block: "center", behavior: effects.still() ? "auto" : "smooth" });
    }, 50);
  };

  const random = () => {
    const others = filtered.map((_, i) => i).filter((i) => filtered[i].youtubeId !== video?.id);
    playBeat(others.length ? pick(others) : 0);
  };

  // Läuft ein Video zu Ende, startet das nächste der Liste (sofern der Browser Autoplay erlaubt).
  useEffect(() =>
    playback.onEnded((id) => {
      const index = filtered.findIndex((b) => b.youtubeId === id);
      if (index >= 0) playBeat(index + 1);
    }),
  );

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
            onChange={(e) => change({ query: e.target.value })}
            placeholder={t.suchePlatzhalter}
            className="field"
          />
        </div>
        <div className="min-w-0">
          <label htmlFor="beat-sortierung" className="label">
            {t.sortieren}
          </label>
          <select id="beat-sortierung" value={sort} onChange={(e) => change({ sort: e.target.value as Sort })} className="field">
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
          <select id="beat-jahr" value={year} onChange={(e) => change({ year: e.target.value })} className="field">
            <option value="">{t.alleJahre}</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
        <label className="switch col-span-2 lg:col-span-1">
          <input type="checkbox" role="switch" checked={freeOnly} onChange={(e) => change({ freeOnly: e.target.checked })} className="switch-input" />
          <span aria-hidden="true" className="switch-track" />
          {t.nurFree}
        </label>
      </div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted" aria-live="polite">
          {filtered.length} {t.von} {beats.length} Beats
          {shown.length < filtered.length ? ` · ${shown.length} ${t.angezeigt}` : ""}
        </p>
        <button type="button" className="btn btn-lime btn-sm" onClick={random} disabled={!filtered.length}>
          {texte.beats.zufall}
        </button>
      </div>
      {filtered.length === 0 ? (
        <EmptyState title={t.leerTitel} description={t.leerText}>
          <button type="button" className="btn btn-ghost mt-5" onClick={() => apply(parse(""))}>
            {t.zuruecksetzen}
          </button>
        </EmptyState>
      ) : (
        <ul ref={list} className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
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
