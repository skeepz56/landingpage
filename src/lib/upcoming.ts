/** „Demnächst“: angekündigte Releases. Von Client und Server genutzt (kein Node-Code). */
import { beatName } from "@/lib/beat-text";
import { isSlug } from "@/lib/wip-format";
import type { Beat } from "@/lib/types";

export const UPCOMING_MAX = 10;
export const UPCOMING_NAME_MAX = 60;
/** So lange nach dem Termin steht noch der Link zum Beat da, danach verschwindet der Eintrag. */
export const RELEASED_DAYS = 30;

export interface UpcomingEntry {
  id: string;
  name: string;
  /** ISO-Zeitpunkt des Releases */
  date: string;
  /** Stash-Track, der als Snippet verlinkt wird */
  slug?: string;
}

export interface Upcoming {
  items: UpcomingEntry[];
  updatedAt: string;
}

const ID = /^[\w-]{1,40}$/;
const CONTROL = /[\u0000-\u001f\u007f]/;

function parseEntry(value: unknown): UpcomingEntry | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  if (Object.keys(v).some((k) => !["id", "name", "date", "slug"].includes(k))) return null;
  if (typeof v.id !== "string" || !ID.test(v.id)) return null;
  const name = typeof v.name === "string" ? v.name.trim() : "";
  if (!name || name.length > UPCOMING_NAME_MAX || CONTROL.test(name)) return null;
  if (typeof v.date !== "string" || Number.isNaN(Date.parse(v.date))) return null;
  let slug: string | undefined;
  if (v.slug !== undefined && v.slug !== null && v.slug !== "") {
    if (!isSlug(v.slug)) return null;
    slug = v.slug;
  }
  return { id: v.id, name, date: new Date(v.date).toISOString(), ...(slug ? { slug } : {}) };
}

/** Eingabe des Besitzers: eine Liste, höchstens 10, eindeutige IDs. null bei jedem Fehler. */
export function parseUpcomingInput(value: unknown): UpcomingEntry[] | null {
  if (!Array.isArray(value) || value.length > UPCOMING_MAX) return null;
  const items: UpcomingEntry[] = [];
  for (const raw of value) {
    const entry = parseEntry(raw);
    if (!entry || items.some((i) => i.id === entry.id)) return null;
    items.push(entry);
  }
  return items;
}

/** Gespeichertes JSON lesen; null bei Unbrauchbarem. */
export function parseUpcoming(value: unknown): Upcoming | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const v = value as { items?: unknown; updatedAt?: unknown };
  const items = parseUpcomingInput(v.items);
  return items && typeof v.updatedAt === "string" && !Number.isNaN(Date.parse(v.updatedAt)) ? { items, updatedAt: v.updatedAt } : null;
}

/** "3 Tage 04:12:09", unter einem Tag "04:12:09". Vergangenes zeigt 00:00:00. */
export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(total / 86400);
  const hms = [Math.floor((total % 86400) / 3600), Math.floor((total % 3600) / 60), total % 60].map((n) => String(n).padStart(2, "0")).join(":");
  return days ? `${days} ${days === 1 ? "Tag" : "Tage"} ${hms}` : hms;
}

const normalize = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

export interface UpcomingView {
  /** Zeitpunkt der Auswertung (ms) */
  now: number;
  /** Noch nicht erschienen, nächster Termin zuerst */
  upcoming: UpcomingEntry[];
  /** Termin vorbei und ein Beat mit gleichem Namen existiert: Link statt Countdown */
  released: { entry: UpcomingEntry; beat: Beat }[];
}

/**
 * Abgelaufene Einträge: gibt es einen Beat mit gleichem Namen, ersetzt ihn ein Link (bis RELEASED_DAYS nach dem Termin),
 * sonst fällt der Eintrag weg.
 */
export function classifyUpcoming(entries: UpcomingEntry[], beats: Beat[], now: number = Date.now()): UpcomingView {
  const upcoming: UpcomingEntry[] = [];
  const released: UpcomingView["released"] = [];
  for (const entry of entries) {
    const at = Date.parse(entry.date);
    if (at > now) {
      upcoming.push(entry);
      continue;
    }
    if (now - at > RELEASED_DAYS * 86400_000) continue;
    const key = normalize(entry.name);
    const beat = key ? beats.find((b) => normalize(beatName(b).name) === key) : undefined; // beats: neueste zuerst
    if (beat) released.push({ entry, beat });
  }
  upcoming.sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  return { now, upcoming, released };
}

/** ISO → Wert für <input type="datetime-local"> in der Zeit des Browsers. */
export function toLocalInput(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
