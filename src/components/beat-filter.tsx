"use client";

import { useState } from "react";
import type { Beat } from "@/lib/types";
import { BeatCard } from "@/components/beat-card";
import { EmptyState } from "@/components/empty-state";

export function BeatFilter({ beats }: { beats: Beat[] }) {
  const [query, setQuery] = useState("");
  const [freeOnly, setFreeOnly] = useState(false);
  const q = query.trim().toLowerCase();
  const filtered = beats.filter((b) => (!freeOnly || b.free) && b.title.toLowerCase().includes(q));

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Beats nach Titel durchsuchen"
          placeholder="Titel, Artist oder Stil suchen"
          className="field sm:max-w-md"
        />
        <label className="flex min-h-11 items-center gap-2 sm:ml-auto">
          <input type="checkbox" checked={freeOnly} onChange={(e) => setFreeOnly(e.target.checked)} className="size-5" />
          Nur „FREE“-Titel
        </label>
      </div>
      <p className="mb-6 text-sm text-muted" aria-live="polite">
        {filtered.length} von {beats.length} Beats
      </p>
      {filtered.length === 0 ? (
        <EmptyState title="Keine Treffer" description="Anderen Suchbegriff probieren oder den Filter abschalten." />
      ) : (
        <ul className="grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((b) => (
            <li key={b.id}>
              <BeatCard beat={b} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
