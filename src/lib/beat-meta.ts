/** Von Hand gepflegte Beat-Angaben (Blob `site/beat-meta.json`). Reine Logik, von Client und Server genutzt. */
import { stimmungen } from "@/content/stimmungen";

export const BPM_MIN = 40;
export const BPM_MAX = 220;
export const MOODS_MAX = 5;
export const SERIES_MAX = 40;
export const COLLABS_MAX = 5;
export const COLLAB_NAME_MAX = 40;
export const URL_MAX = 200;

const ROOTS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
/** Feste Liste: "A Moll", "C# Dur" … */
export const KEYS: readonly string[] = ROOTS.flatMap((root) => [`${root} Dur`, `${root} Moll`]);
export const MOODS: readonly string[] = stimmungen;

export interface Collaborator {
  name: string;
  /** nur https */
  url?: string;
}

export interface BeatMetaEntry {
  bpm?: number;
  key?: string;
  moods?: string[];
  series?: string;
  collaborators?: Collaborator[];
}

export type BeatMetaMap = Record<string, BeatMetaEntry>;

const ID = /^[\w-]{11}$/;
const CONTROL = /[\u0000-\u001f\u007f]/;
export const isVideoId = (value: unknown): value is string => typeof value === "string" && ID.test(value);

const isBlank = (v: unknown) => v === undefined || v === null || v === "";
const plain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/** Nur https-Adressen. */
export function parseHttpsUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim();
  if (!text || text.length > URL_MAX) return null;
  try {
    const url = new URL(text);
    return url.protocol === "https:" && !!url.hostname && !url.username && !url.password ? url.toString() : null;
  } catch {
    return null;
  }
}

/**
 * Prüft die Eingabe für einen Beat. null = ungültig, `{}` = nichts gesetzt (löscht den Eintrag).
 * Leere Felder fehlen im Ergebnis; es wird nichts ergänzt.
 */
export function parseBeatMetaEntry(value: unknown): BeatMetaEntry | null {
  if (!plain(value)) return null;
  if (Object.keys(value).some((k) => !["bpm", "key", "moods", "series", "collaborators"].includes(k))) return null;
  const out: BeatMetaEntry = {};

  if (!isBlank(value.bpm)) {
    if (typeof value.bpm !== "number" || !Number.isInteger(value.bpm) || value.bpm < BPM_MIN || value.bpm > BPM_MAX) return null;
    out.bpm = value.bpm;
  }
  if (!isBlank(value.key)) {
    if (typeof value.key !== "string" || !KEYS.includes(value.key)) return null;
    out.key = value.key;
  }
  if (!isBlank(value.moods)) {
    if (!Array.isArray(value.moods) || value.moods.length > MOODS_MAX) return null;
    if (value.moods.some((m) => typeof m !== "string" || !MOODS.includes(m)) || new Set(value.moods).size !== value.moods.length) return null;
    if (value.moods.length) out.moods = value.moods as string[];
  }
  if (!isBlank(value.series)) {
    if (typeof value.series !== "string") return null;
    const series = value.series.trim();
    if (series.length > SERIES_MAX || CONTROL.test(series)) return null;
    if (series) out.series = series;
  }
  if (!isBlank(value.collaborators)) {
    if (!Array.isArray(value.collaborators) || value.collaborators.length > COLLABS_MAX) return null;
    const list: Collaborator[] = [];
    for (const item of value.collaborators) {
      if (!plain(item) || Object.keys(item).some((k) => k !== "name" && k !== "url")) return null;
      const name = typeof item.name === "string" ? item.name.trim() : "";
      if (!name || name.length > COLLAB_NAME_MAX || CONTROL.test(name)) return null;
      if (!isBlank(item.url)) {
        const url = parseHttpsUrl(item.url);
        if (!url) return null;
        list.push({ name, url });
      } else list.push({ name });
    }
    if (list.length) out.collaborators = list;
  }
  return out;
}

export const isEmptyEntry = (entry: BeatMetaEntry) => Object.keys(entry).length === 0;

/** Gespeichertes JSON lesen: ungültige Einträge und Schlüssel fallen weg, der Rest bleibt benutzbar. */
export function parseBeatMeta(value: unknown): BeatMetaMap {
  if (!plain(value)) return {};
  const map: BeatMetaMap = {};
  for (const [id, raw] of Object.entries(value)) {
    if (!isVideoId(id)) continue;
    const entry = parseBeatMetaEntry(raw);
    if (entry && !isEmptyEntry(entry)) map[id] = entry;
  }
  return map;
}

/** Slug eines Serien- oder Artist-Namens für die Adresse (/beats/serie/<slug>, /collabs/<slug>). */
export function nameSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}
