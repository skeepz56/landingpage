/** Story: Beats nach Jahr gruppiert, mit Meilensteinen und Handeinträgen. Reine Logik. */
import { yearMonth } from "@/lib/catalog-stats";
import type { Beat } from "@/lib/types";

export const MILESTONE_STEP = 50;

export interface ManualEntry {
  datum: string;
  titel: string;
  text?: string;
}

export type TimelineItem =
  | { kind: "first"; date: string; beat: Beat; n: number }
  | { kind: "milestone"; date: string; beat: Beat; n: number }
  | { kind: "manual"; date: string; title: string; text?: string };

export interface TimelineYear {
  year: number;
  /** Beats in diesem Jahr (0, wenn das Jahr nur Handeinträge hat) */
  count: number;
  /** Erster Beat des Jahres */
  first?: Beat;
  /** Nach Datum sortiert */
  items: TimelineItem[];
}

const validDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T12:00:00Z`));

/** Jahre aufsteigend. Ungültige Handeinträge (Datum oder Titel) werden übersprungen. */
export function buildTimeline(beats: Beat[], manual: readonly ManualEntry[] = []): TimelineYear[] {
  const ascending = [...beats].sort((a, b) => Date.parse(a.publishedAt) - Date.parse(b.publishedAt));
  const years = new Map<number, TimelineYear>();
  const yearOf = (year: number) => {
    let y = years.get(year);
    if (!y) years.set(year, (y = { year, count: 0, items: [] }));
    return y;
  };

  ascending.forEach((beat, index) => {
    const stamp = yearMonth(beat.publishedAt);
    if (!stamp) return;
    const y = yearOf(stamp.year);
    y.count++;
    y.first ??= beat;
    const n = index + 1;
    if (n === 1) y.items.push({ kind: "first", date: beat.publishedAt, beat, n });
    else if (n % MILESTONE_STEP === 0) y.items.push({ kind: "milestone", date: beat.publishedAt, beat, n });
  });

  for (const entry of manual) {
    if (!validDate(entry.datum) || !entry.titel.trim()) continue;
    const date = `${entry.datum}T12:00:00Z`;
    const year = yearMonth(date)?.year;
    if (year) yearOf(year).items.push({ kind: "manual", date, title: entry.titel.trim(), ...(entry.text?.trim() ? { text: entry.text.trim() } : {}) });
  }

  for (const y of years.values()) y.items.sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  return [...years.values()].sort((a, b) => a.year - b.year);
}
