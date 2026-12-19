import { cacheLife, cacheTag } from "next/cache";
import { kvConfigured } from "@/lib/kv";
import { readJson, writeJson } from "@/lib/json-store";
import { parseNow, type Now, type NowInput } from "@/lib/now-input";

/** Server-only. "Gerade dran" in Redis (`site:now`, früher Blob `site/now.json`); selten geschrieben, gelesen mit Cache + Tag "now". */
const KEY = "site:now";
const LEGACY_PATH = "site/now.json";

/** Direkt aus dem Speicher (Besitzer-API). null, wenn nichts gesetzt ist; wirft bei Speicherfehlern. */
export async function readNowRaw(): Promise<Now | null> {
  if (!kvConfigured()) return null;
  return parseNow(await readJson(KEY, LEGACY_PATH));
}

/**
 * Für die Startseite: zwischengespeichert, die Besitzer-API löscht den Tag "now" beim Speichern.
 * Fehler werden nicht mitgespeichert (die Funktion wirft), der Aufrufer fängt sie.
 */
export async function readNow(): Promise<Now | null> {
  "use cache";
  cacheTag("now");
  cacheLife("hours");
  return readNowRaw();
}

export async function writeNow(input: NowInput): Promise<Now> {
  const now: Now = { ...input, updatedAt: new Date().toISOString() };
  await writeJson(KEY, now);
  return now;
}
