/** Filteroptionen und Kurzangaben aus den gepflegten Beat-Daten. Reine Logik. */
import type { Beat } from "@/lib/types";

export const BPM_BUCKETS: readonly (readonly [number, number])[] = [
  [0, 79],
  [80, 99],
  [100, 119],
  [120, 139],
  [140, 159],
  [160, 999],
];

/** "80-99" für die Adresse; "<80" und "160+" werden als 0-79 und 160-999 geschrieben. */
export const bucketValue = ([from, to]: readonly [number, number]) => `${from}-${to}`;

export function bucketLabel([from, to]: readonly [number, number]): string {
  if (from === 0) return `unter ${to + 1}`;
  if (to >= 999) return `${from} und mehr`;
  return `${from} bis ${to}`;
}

export function inBucket(bpm: number | undefined, value: string): boolean {
  const m = value.match(/^(\d+)-(\d+)$/);
  return !!bpm && !!m && bpm >= Number(m[1]) && bpm <= Number(m[2]);
}

const sorted = (set: Set<string>) => [...set].sort((a, b) => a.localeCompare(b, "de", { sensitivity: "base" }));

/** Nur Optionen, die bei mindestens einem Beat vorkommen. */
export function filterOptions(beats: Beat[]) {
  const keys = new Set<string>();
  const moods = new Set<string>();
  const series = new Set<string>();
  const buckets = new Set<string>();
  for (const b of beats) {
    if (b.musicalKey) keys.add(b.musicalKey);
    b.moods?.forEach((m) => moods.add(m));
    if (b.series) series.add(b.series);
    const bucket = BPM_BUCKETS.find(([from, to]) => b.bpm && b.bpm >= from && b.bpm <= to);
    if (bucket) buckets.add(bucketValue(bucket));
  }
  return {
    keys: sorted(keys),
    moods: sorted(moods),
    series: sorted(series),
    buckets: BPM_BUCKETS.filter((bucket) => buckets.has(bucketValue(bucket))).map((bucket) => ({ value: bucketValue(bucket), label: bucketLabel(bucket) })),
  };
}

/** "140 BPM · A Moll" (ohne Stimmungen); leer, wenn nichts gepflegt ist. */
export function factsLine(beat: Pick<Beat, "bpm" | "musicalKey" | "moods">, withMoods = true): string {
  return [beat.bpm ? `${beat.bpm} BPM` : "", beat.musicalKey ?? "", withMoods ? (beat.moods ?? []).join(", ") : ""].filter(Boolean).join(" · ");
}
