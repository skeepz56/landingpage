import { cacheLife, cacheTag } from "next/cache";
import { kvConfigured } from "@/lib/kv";
import { readJson, writeJson } from "@/lib/json-store";
import { parseUpcoming, type Upcoming, type UpcomingEntry } from "@/lib/upcoming";

/** Server-only. „Demnächst“ in Redis (`site:upcoming`, früher Blob `site/upcoming.json`); selten geschrieben, gelesen mit Cache + Tag "upcoming". */
const KEY = "site:upcoming";
const LEGACY_PATH = "site/upcoming.json";

/** Direkt aus dem Speicher (Besitzer-API). null, wenn nichts gesetzt ist; wirft bei Speicherfehlern. */
export async function readUpcomingRaw(): Promise<Upcoming | null> {
  if (!kvConfigured()) return null;
  return parseUpcoming(await readJson(KEY, LEGACY_PATH));
}

/** Für die Startseite: zwischengespeichert, die Besitzer-API löscht den Tag "upcoming" beim Speichern. */
export async function readUpcoming(): Promise<Upcoming | null> {
  "use cache";
  cacheTag("upcoming");
  cacheLife("hours");
  return readUpcomingRaw();
}

export async function writeUpcoming(items: UpcomingEntry[]): Promise<Upcoming> {
  const value: Upcoming = { items, updatedAt: new Date().toISOString() };
  await writeJson(KEY, value);
  return value;
}
