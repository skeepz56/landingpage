"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Beat } from "@/lib/types";
import { BeatCard } from "@/components/beat-card";
import { EmptyState } from "@/components/empty-state";
import { RadioButton } from "@/components/radio";
import { beatName, beatYear } from "@/lib/beat-text";
import { filterOptions, inBucket } from "@/lib/beat-facts";
import { keyIsFree, shortcuts } from "@/lib/shortcuts";
import { effects } from "@/lib/effects";
import { playback, useVideo } from "@/lib/playback";
import { reactive } from "@/lib/reactive";
import { texte } from "@/content/texte";

const STEP = 24;
const t = texte.beats.filter;

type Sort = keyof typeof t.sortierung;
type Filters = { query: string; sort: Sort; year: string; freeOnly: boolean; bpm: string; key: string; mood: string; series: string };

/** Filter stehen in der Adresse: ?q=…&sort=…&jahr=…&free=1&bpm=80-99&key=A%20Moll&stimmung=…&serie=… */
function parse(search: string): Filters {
  const p = new URLSearchParams(search);
  const sort = p.get("sort") ?? "";
  return {
    query: p.get("q") ?? "",
    sort: Object.hasOwn(t.sortierung, sort) ? (sort as Sort) : "neu",
    year: p.get("jahr") ?? "",
    freeOnly: p.get("free") === "1",
    bpm: p.get("bpm") ?? "",
    key: p.get("key") ?? "",
    mood: p.get("stimmung") ?? "",
    series: p.get("serie") ?? "",
  };
}

function serialize({ query, sort, year, freeOnly, bpm, key, mood, series }: Filters): string {
  const p = new URLSearchParams();
  if (query) p.set("q", query);
  if (sort !== "neu") p.set("sort", sort);
  if (year) p.set("jahr", year);
  if (freeOnly) p.set("free", "1");
  if (bpm) p.set("bpm", bpm);
  if (key) p.set("key", key);
  if (mood) p.set("stimmung", mood);
  if (series) p.set("serie", series);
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
  /** Erst nach einer Filteränderung einblenden; die erste Liste steht sofort (kein Flackern beim Laden). */
  const [fade, setFade] = useState(false);
  /** Wärmestrich am Listenende, kurz nach dem automatischen Nachladen. */
  const [warm, setWarm] = useState(false);
  const list = useRef<HTMLUListElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const moreButton = useRef<HTMLButtonElement>(null);
  /** Läuft gerade ein Thermal-Scan (Zufalls-Beat)? */
  const scanning = useRef(false);
  const scanTimers = useRef<number[]>([]);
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

  const { query, sort, year, freeOnly, bpm, key, mood, series } = filters;
  const options = useMemo(() => filterOptions(beats), [beats]);
  const hasFacets = !!(options.buckets.length || options.keys.length || options.moods.length || options.series.length);
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const years = [...new Set(beats.map((b) => beatYear(b.publishedAt)))].filter(Boolean).sort().reverse();
  const filtered = beats.filter((b) => {
    const text = `${b.name ?? ""} ${b.title}`.toLowerCase();
    return (
      (!freeOnly || b.free) &&
      (!year || beatYear(b.publishedAt) === year) &&
      (!bpm || inBucket(b.bpm, bpm)) &&
      (!key || b.musicalKey === key) &&
      (!mood || !!b.moods?.includes(mood)) &&
      (!series || b.series === series) &&
      words.every((w) => text.includes(w))
    );
  });
  // `beats` kommt neueste zuerst an.
  if (sort === "alt") filtered.reverse();
  if (sort === "az") filtered.sort((a, b) => beatName(a).name.localeCompare(beatName(b).name, "de", { sensitivity: "base" }));
  const shown = filtered.slice(0, visible);
  const hasActiveFilter = !!(query || year || freeOnly || bpm || key || mood || series);

  /** Jede Filteränderung beginnt wieder bei der ersten Seite. */
  const apply = (next: Filters) => {
    const written = serialize(next);
    setFilters(next);
    setVisible(STEP);
    setFade(true);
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

  /**
   * Thermal-Scan: eine Glanzwelle läuft in ca. 400 ms über bis zu sechs Karten und landet auf dem Beat; erst dann startet er.
   * Die Karten bekommen nur ein Attribut (kein React-Rendern pro Schritt).
   */
  const scan = (target: number) => {
    if (scanning.current) return;
    scanning.current = true;
    // Fehlt die Karte noch (Liste ist nachgeladen), erst anzeigen.
    if (target >= visible) setVisible(Math.ceil((target + 1) / STEP) * STEP);
    const timer = (fn: () => void, ms: number) => scanTimers.current.push(window.setTimeout(fn, ms));
    timer(() => {
      const items = list.current?.children;
      if (!items?.[target]) {
        scanning.current = false;
        playBeat(target);
        return;
      }
      // Erst zur Zielkarte springen (ohne Fahrt), dann läuft die Welle sichtbar darüber.
      items[target].scrollIntoView({ block: "center", behavior: "auto" });
      const path: number[] = [];
      for (let i = Math.max(0, target - 5); i <= target; i++) path.push(i);
      const each = 400 / path.length;
      path.forEach((index, n) =>
        timer(() => {
          if (n > 0) items[path[n - 1]]?.removeAttribute("data-scan");
          items[index]?.setAttribute("data-scan", index === target ? "hit" : "");
        }, n * each),
      );
      timer(() => {
        scanning.current = false;
        playBeat(target);
      }, 400);
      timer(() => items[target]?.removeAttribute("data-scan"), 1200);
    }, 60);
  };

  useEffect(
    () => () => {
      scanTimers.current.forEach((id) => window.clearTimeout(id));
      scanTimers.current = [];
    },
    [],
  );

  const random = () => {
    const others = filtered.map((_, i) => i).filter((i) => filtered[i].youtubeId !== video?.id);
    const target = others.length ? pick(others) : 0;
    // Weniger Bewegung oder Effekte aus: direkt springen.
    if (effects.still()) playBeat(target);
    else scan(target);
  };

  // "/" springt in die Suche (nicht beim Tippen, abschaltbar wie die anderen Seiten-Kürzel).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || !shortcuts.enabled() || !keyIsFree(e)) return;
      const input = document.getElementById("beat-suche");
      if (!input) return;
      e.preventDefault();
      input.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // Läuft ein Video zu Ende, startet das nächste der Liste (sofern der Browser Autoplay erlaubt).
  useEffect(() =>
    playback.onEnded((id) => {
      // Im Radio entscheidet das Radio über den nächsten Beat.
      if (playback.get()?.radio) return;
      const index = filtered.findIndex((b) => b.youtubeId === id);
      if (index >= 0) playBeat(index + 1);
    }),
  );

  // Am Listenende automatisch nachladen. Der Knopf bleibt als Rückfall; der Fokus wandert nur, wenn er auf dem Knopf liegt.
  const total = filtered.length;
  useEffect(() => {
    const end = sentinel.current;
    if (!end || visible >= total) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        if (document.activeElement === moreButton.current && visible + STEP >= total) {
          window.requestAnimationFrame(() => list.current?.children[visible]?.querySelector<HTMLElement>("h3 a")?.focus());
        }
        setWarm(true);
        setVisible(visible + STEP);
      },
      { rootMargin: "0px 0px 600px 0px" },
    );
    observer.observe(end);
    return () => observer.disconnect();
  }, [visible, total]);
  useEffect(() => {
    if (!warm) return;
    const id = window.setTimeout(() => setWarm(false), 800);
    return () => window.clearTimeout(id);
  }, [warm, visible]);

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
      {hasFacets ? (
        <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {options.buckets.length ? (
          <div className="min-w-0">
            <label htmlFor="beat-bpm" className="label">
              {t.bpm}
            </label>
            <select id="beat-bpm" value={bpm} onChange={(e) => change({ bpm: e.target.value })} className="field">
              <option value="">{t.alleBpm}</option>
              {options.buckets.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        {options.keys.length ? (
          <div className="min-w-0">
            <label htmlFor="beat-tonart" className="label">
              {t.tonart}
            </label>
            <select id="beat-tonart" value={key} onChange={(e) => change({ key: e.target.value })} className="field">
              <option value="">{t.alleTonarten}</option>
              {options.keys.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        {options.moods.length ? (
          <div className="min-w-0">
            <label htmlFor="beat-stimmung" className="label">
              {t.stimmung}
            </label>
            <select id="beat-stimmung" value={mood} onChange={(e) => change({ mood: e.target.value })} className="field">
              <option value="">{t.alleStimmungen}</option>
              {options.moods.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        {options.series.length ? (
          <div className="min-w-0">
            <label htmlFor="beat-serie" className="label">
              {t.serie}
            </label>
            <select id="beat-serie" value={series} onChange={(e) => change({ series: e.target.value })} className="field">
              <option value="">{t.alleSerien}</option>
              {options.series.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        </div>
      ) : null}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted" aria-live="polite">
          {filtered.length} {t.von} {beats.length} Beats
          {shown.length < filtered.length ? ` · ${shown.length} ${t.angezeigt}` : ""}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <RadioButton
            className="btn btn-ghost btn-sm"
            title={hasActiveFilter ? texte.radio.gefiltert : texte.radio.knopfTitel}
            items={filtered.map((b) => ({ id: b.youtubeId, title: beatName(b).name, bpm: b.bpm }))}
          />
          <button type="button" className="btn btn-lime btn-sm" onClick={random} disabled={!filtered.length}>
            {texte.beats.zufall}
          </button>
        </div>
      </div>
      {filtered.length === 0 ? (
        <EmptyState title={t.leerTitel} description={t.leerText}>
          <button type="button" className="btn btn-ghost mt-5" onClick={() => apply(parse(""))}>
            {t.zuruecksetzen}
          </button>
        </EmptyState>
      ) : (
        <ul ref={list} data-fade={fade || undefined} className="beat-grid grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((b) => (
            <li key={b.id} className="min-w-0">
              <BeatCard beat={b} />
            </li>
          ))}
        </ul>
      )}
      {filtered.length ? <div ref={sentinel} aria-hidden="true" className="heat-line" data-on={warm || undefined} /> : null}
      {shown.length < filtered.length ? (
        <div className="mt-6 flex justify-center">
          <button ref={moreButton} type="button" className="btn btn-ghost" onClick={more}>
            {t.mehrLaden}
          </button>
        </div>
      ) : null}
    </div>
  );
}
