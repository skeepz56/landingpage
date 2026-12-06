/** Serien und Collabs aus den gepflegten Beat-Angaben. Reine Logik. */
import { nameSlug } from "@/lib/beat-meta";
import type { Beat } from "@/lib/types";

export interface Group {
  slug: string;
  name: string;
  /** neueste zuerst (wie die Beat-Liste) */
  beats: Beat[];
  /** Nur Collabs: Link zum Artist, falls bei einem Beat gepflegt (https) */
  url?: string;
}

function collect(beats: Beat[], names: (beat: Beat) => { name: string; url?: string }[]): Group[] {
  const groups = new Map<string, Group>();
  for (const beat of beats) {
    for (const { name, url } of names(beat)) {
      const slug = nameSlug(name);
      if (!slug) continue;
      const group = groups.get(slug) ?? { slug, name, beats: [] };
      if (!group.beats.includes(beat)) group.beats.push(beat);
      if (!group.url && url) group.url = url;
      groups.set(slug, group);
    }
  }
  return [...groups.values()].sort((a, b) => a.name.localeCompare(b.name, "de", { sensitivity: "base" }));
}

export const seriesGroups = (beats: Beat[]) => collect(beats, (b) => (b.series ? [{ name: b.series }] : []));
export const collabGroups = (beats: Beat[]) => collect(beats, (b) => b.collaborators ?? []);

export const findSeries = (beats: Beat[], slug: string) => seriesGroups(beats).find((g) => g.slug === slug);
export const findCollab = (beats: Beat[], slug: string) => collabGroups(beats).find((g) => g.slug === slug);

export const seriesPath = (name: string) => `/beats/serie/${nameSlug(name)}`;
export const collabPath = (name: string) => `/collabs/${nameSlug(name)}`;

const month = (iso: string) => new Date(iso).toLocaleDateString("de-DE", { month: "long", year: "numeric", timeZone: "Europe/Berlin" });

/** "Von Mai 2023 bis Juli 2024" bzw. "Mai 2023" bei einem Beat oder gleichem Monat. */
export function spanText(beats: Beat[]): string {
  if (!beats.length) return "";
  const first = month(beats[beats.length - 1].publishedAt);
  const last = month(beats[0].publishedAt);
  return first === last ? first : `Von ${first} bis ${last}`;
}
