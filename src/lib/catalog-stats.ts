/** Zahlen aus dem Katalog für das Stats-Band und /wrapped. Nur echte Daten; was fehlt, bleibt weg. Reine Logik. */
import type { Beat } from "@/lib/types";

/** Ab so vielen Beats mit BPM zählt das häufigste Tempo (darunter wäre es Zufall). */
export const MIN_BPM_SAMPLE = 5;

const zone = "Europe/Berlin";

/** Jahr und Monat (1 bis 12) in Berliner Zeit; null bei kaputtem Datum. */
export function yearMonth(iso: string): { year: number; month: number } | null {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const [year, month] = d
    .toLocaleDateString("en-CA", { year: "numeric", month: "2-digit", timeZone: zone })
    .split("-")
    .map(Number);
  return { year, month };
}

export const monthName = (month: number) => new Date(Date.UTC(2000, month - 1, 15)).toLocaleDateString("de-DE", { month: "long", timeZone: "UTC" });

/** Häufigster Eintrag; bei Gleichstand der erste in `order`. */
function mostCommon<T>(values: T[], order: (a: T, b: T) => number): { value: T; count: number } | undefined {
  const counts = new Map<T, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  const [top] = [...counts.entries()].sort((a, b) => b[1] - a[1] || order(a[0], b[0]));
  return top ? { value: top[0], count: top[1] } : undefined;
}

/** Nur wenn jeder Beat eine Länge hat; sonst wäre die Summe zu klein und damit falsch. */
export function totalHours(beats: Beat[]): number | undefined {
  if (!beats.length || beats.some((b) => !b.seconds)) return undefined;
  return Math.round((beats.reduce((sum, b) => sum + (b.seconds ?? 0), 0) / 3600) * 10) / 10;
}

export interface CatalogStats {
  total: number;
  thisYear: number;
  hours?: number;
  topBpm?: { bpm: number; count: number };
  busiestMonth?: { year: number; month: number; count: number };
}

export function catalogStats(beats: Beat[], now: Date = new Date()): CatalogStats {
  const year = yearMonth(now.toISOString())?.year;
  const stamps = beats.map((b) => yearMonth(b.publishedAt)).filter((v): v is { year: number; month: number } => !!v);
  const bpms = beats.flatMap((b) => (b.bpm ? [b.bpm] : []));
  const month = mostCommon(
    stamps.map((s) => s.year * 100 + s.month),
    (a, b) => b - a, // bei Gleichstand der jüngere Monat
  );
  const top = bpms.length >= MIN_BPM_SAMPLE ? mostCommon(bpms, (a, b) => a - b) : undefined;
  return {
    total: beats.length,
    thisYear: stamps.filter((s) => s.year === year).length,
    ...(totalHours(beats) !== undefined ? { hours: totalHours(beats) } : {}),
    ...(top ? { topBpm: { bpm: top.value, count: top.count } } : {}),
    ...(month ? { busiestMonth: { year: Math.floor(month.value / 100), month: month.value % 100, count: month.count } } : {}),
  };
}

/** Jahre mit mindestens einem Beat, neueste zuerst. */
export function wrappedYears(beats: Beat[]): number[] {
  return [...new Set(beats.map((b) => yearMonth(b.publishedAt)?.year).filter((y): y is number => !!y))].sort((a, b) => b - a);
}

export interface YearStats {
  year: number;
  count: number;
  topMonth?: { month: number; count: number };
  /** Nur gesetzt, wenn alle Beats des Jahres eine Länge haben */
  longest?: Beat;
  favouriteMood?: { mood: string; count: number };
  newest: Beat;
}

export function yearStats(beats: Beat[], year: number): YearStats | undefined {
  const mine = beats.filter((b) => yearMonth(b.publishedAt)?.year === year);
  if (!mine.length) return undefined;
  const month = mostCommon(
    mine.map((b) => yearMonth(b.publishedAt)!.month),
    (a, b) => b - a,
  );
  const mood = mostCommon(
    mine.flatMap((b) => b.moods ?? []),
    (a, b) => a.localeCompare(b, "de"),
  );
  const newest = [...mine].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))[0];
  const longest = mine.every((b) => b.seconds) ? [...mine].sort((a, b) => (b.seconds ?? 0) - (a.seconds ?? 0))[0] : undefined;
  return {
    year,
    count: mine.length,
    ...(month ? { topMonth: { month: month.value, count: month.count } } : {}),
    ...(longest ? { longest } : {}),
    ...(mood ? { favouriteMood: { mood: mood.value, count: mood.count } } : {}),
    newest,
  };
}

/** "3:05" */
export function clock(seconds: number): string {
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
