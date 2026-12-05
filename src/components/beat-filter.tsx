"use client";

import { useMemo, useState } from "react";
import type { Beat } from "@/lib/types";
import { BeatCard } from "@/components/beat-card";
import { EmptyState } from "@/components/empty-state";

export function BeatFilter({ beats }: { beats: Beat[] }) {
  const [query, setQuery] = useState("");
  const [freeOnly, setFreeOnly] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return beats.filter((b) => {
      if (freeOnly && !b.free) return false;
      if (!q) return true;
      return [b.title, b.genre, b.musicalKey, String(b.bpm ?? "")]
        .filter(Boolean)
        .some((v) => v!.toLowerCase().includes(q));
    });
  }, [beats, query, freeOnly]);

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-2 rounded-full border border-line bg-surface px-4 transition-colors focus-within:border-accent">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className="size-4 text-muted">
            <circle cx="11" cy="11" r="7" /><path d="M21 21l-4-4" />
          </svg>
          <label className="sr-only" htmlFor="beat-search">Beats durchsuchen</label>
          <input
            id="beat-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Suchen (Titel, Genre, Key, BPM)…"
            className="h-10 w-full bg-transparent text-sm text-ink placeholder:text-muted"
          />
        </div>
        <label className="inline-flex items-center gap-2 text-sm text-muted">
          <input
            type="checkbox"
            checked={freeOnly}
            onChange={(e) => setFreeOnly(e.target.checked)}
            className="size-4 accent-[var(--color-accent)]"
          />
          Nur „FREE“-Titel
        </label>
      </div>

      <p className="meta mb-4" aria-live="polite">
        {filtered.length} von {beats.length} Beats
      </p>

      {filtered.length === 0 ? (
        <EmptyState title="Keine Treffer" description="Anderer Suchbegriff oder Filter." />
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((b, i) => (
            <li key={b.id}><BeatCard beat={b} index={i} /></li>
          ))}
        </ul>
      )}
    </div>
  );
}
