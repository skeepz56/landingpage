import { isSlug } from "@/lib/wip-format";

/** "Gerade dran": kurzer Status für die Startseite. Von Client und Server genutzt (kein Node-Code). */
export const NOW_TEXT_MAX = 120;
export const NOW_BPM_MIN = 40;
export const NOW_BPM_MAX = 300;

export interface NowInput {
  text: string;
  bpm?: number;
  /** Stash-Track, der als Snippet verlinkt wird */
  slug?: string;
  hidden: boolean;
}

export interface Now extends NowInput {
  updatedAt: string;
}

/** Prüft die Eingabe des Besitzers; null bei Unbekanntem, falschem Typ, leerem oder zu langem Text. */
export function parseNowInput(value: unknown): NowInput | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  if (Object.keys(v).some((k) => !["text", "bpm", "slug", "hidden"].includes(k))) return null;
  const text = typeof v.text === "string" ? v.text.trim() : "";
  if (!text || text.length > NOW_TEXT_MAX) return null;
  let bpm: number | undefined;
  if (v.bpm !== undefined && v.bpm !== null && v.bpm !== "") {
    if (typeof v.bpm !== "number" || !Number.isInteger(v.bpm) || v.bpm < NOW_BPM_MIN || v.bpm > NOW_BPM_MAX) return null;
    bpm = v.bpm;
  }
  let slug: string | undefined;
  if (v.slug !== undefined && v.slug !== null && v.slug !== "") {
    if (!isSlug(v.slug)) return null;
    slug = v.slug;
  }
  if (v.hidden !== undefined && typeof v.hidden !== "boolean") return null;
  return { text, ...(bpm !== undefined ? { bpm } : {}), ...(slug ? { slug } : {}), hidden: v.hidden === true };
}

/** Gespeichertes JSON lesen; null bei Unbrauchbarem. */
export function parseNow(value: unknown): Now | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const { updatedAt, ...rest } = value as Record<string, unknown>;
  const input = parseNowInput(rest);
  return input && typeof updatedAt === "string" && !Number.isNaN(Date.parse(updatedAt)) ? { ...input, updatedAt } : null;
}

const plural = (n: number, one: string, many: string) => `vor ${n} ${n === 1 ? one : many}`;

/** "vor 2 Tagen" usw.; ab einem Monat das Datum. */
export function vorZeit(iso: string, now = Date.now()): string {
  const diff = Math.max(0, now - Date.parse(iso));
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "gerade eben";
  if (minutes < 60) return plural(minutes, "Minute", "Minuten");
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return plural(hours, "Stunde", "Stunden");
  const days = Math.floor(hours / 24);
  if (days < 7) return plural(days, "Tag", "Tagen");
  if (days < 30) return plural(Math.floor(days / 7), "Woche", "Wochen");
  return `am ${new Date(iso).toLocaleDateString("de-DE", { day: "2-digit", month: "short", year: "numeric", timeZone: "Europe/Berlin" })}`;
}
