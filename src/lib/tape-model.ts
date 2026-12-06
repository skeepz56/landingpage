import { isSlug, isToken } from "@/lib/wip-format";

/**
 * Persönliche Tapes: eine Mappe aus Tracks für eine Person (`/t/<id>`). Reine Logik ohne Speicherzugriff (testbar).
 * Blob `ids/tapes/<id>.json`, die id ist wie ein Share-Token 128 Bit base64url.
 */
export const TAPE_PREFIX = "ids/tapes";
export const TAPE_INDEX_PATH = `${TAPE_PREFIX}/index.json`;
export const TAPE_TITLE_MAX = 60;
export const TAPE_GREETING_MAX = 500;
export const TAPE_TRACKS_MAX = 50;

export interface Tape {
  id: string;
  title: string;
  /** Begrüßungstext, darf leer sein */
  greeting: string;
  /** Reihenfolge der Tracks (Slugs) */
  slugs: string[];
  createdAt: string;
  /** ISO-Zeitpunkt oder null = läuft nie ab */
  expiresAt: string | null;
}

export type TapeStatus = "aktiv" | "abgelaufen";

export const tapeStatus = (t: Pick<Tape, "expiresAt">, now = Date.now()): TapeStatus =>
  t.expiresAt && Date.parse(t.expiresAt) <= now ? "abgelaufen" : "aktiv";

export const tapePath = (id: string) => `${TAPE_PREFIX}/${id}.json`;

export interface TapeInput {
  title: string;
  greeting: string;
  slugs: string[];
  expiresAt: string | null;
}

/** Streng für Eingaben des Besitzers: null bei Fehlern, nie stilles Kürzen. */
export function parseTapeInput(value: unknown, now = Date.now()): TapeInput | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  if (Object.keys(v).some((k) => !["title", "greeting", "slugs", "expiresAt"].includes(k))) return null;
  const title = typeof v.title === "string" ? v.title.trim() : "";
  if (!title || title.length > TAPE_TITLE_MAX) return null;
  const greeting = v.greeting === undefined ? "" : typeof v.greeting === "string" ? v.greeting.trim() : null;
  if (greeting === null || greeting.length > TAPE_GREETING_MAX) return null;
  const slugs = v.slugs;
  if (!Array.isArray(slugs) || !slugs.length || slugs.length > TAPE_TRACKS_MAX) return null;
  if (!slugs.every(isSlug) || new Set(slugs).size !== slugs.length) return null;
  let expiresAt: string | null = null;
  if (v.expiresAt !== undefined && v.expiresAt !== null && v.expiresAt !== "") {
    if (typeof v.expiresAt !== "string") return null;
    const time = Date.parse(v.expiresAt);
    if (!Number.isFinite(time) || time <= now) return null;
    expiresAt = new Date(time).toISOString();
  }
  return { title, greeting, slugs: slugs as string[], expiresAt };
}

/** Nachsichtig für gespeicherte Daten. */
export function parseTape(id: string, value: unknown): Tape | null {
  if (!isToken(id) || !value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  if (typeof v.title !== "string" || typeof v.createdAt !== "string") return null;
  if (v.expiresAt !== null && v.expiresAt !== undefined && typeof v.expiresAt !== "string") return null;
  const slugs = Array.isArray(v.slugs) ? [...new Set(v.slugs.filter(isSlug))].slice(0, TAPE_TRACKS_MAX) : [];
  return {
    id,
    title: v.title.slice(0, TAPE_TITLE_MAX),
    greeting: typeof v.greeting === "string" ? v.greeting.slice(0, TAPE_GREETING_MAX) : "",
    slugs,
    createdAt: v.createdAt,
    expiresAt: typeof v.expiresAt === "string" ? v.expiresAt : null,
  };
}

/** Der Tape gewährt Zugriff auf diesen Track, wenn er nicht abgelaufen ist und den Slug enthält. */
export const tapeGrants = (tape: Tape | null, slug: string, now = Date.now()): boolean =>
  !!tape && tapeStatus(tape, now) === "aktiv" && tape.slugs.includes(slug);

/** Index-Blob: nur Kennungen, damit der Besitzer ohne list() auskommt. */
export function parseTapeIndex(value: unknown): string[] {
  const ids = (value as { ids?: unknown } | null)?.ids;
  return Array.isArray(ids) ? [...new Set(ids.filter(isToken))] : [];
}
