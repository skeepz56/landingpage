import { createHash } from "node:crypto";
import type { Beat } from "@/lib/types";
import { kvConfigured } from "@/lib/kv";
import { readJson, writeJson } from "@/lib/json-store";

/**
 * Server-only. Letztes erfolgreiches Beat-Ergebnis der YouTube-Data-API in Redis (`site:beats-cache`,
 * früher Blob `site/beats-cache.json`), als Rückfall, wenn die API ausfällt (vor Archiv + RSS).
 * Geschrieben wird nur bei geänderter Liste und höchstens einmal pro Stunde je Instanz.
 */
const KEY = "site:beats-cache";
const LEGACY_PATH = "site/beats-cache.json";
const MIN_INTERVAL_MS = 60 * 60 * 1000;

const hashOf = (beats: Beat[]) => createHash("sha256").update(JSON.stringify(beats)).digest("hex");

let lastHash: string | undefined;
let lastWrite = 0;

export async function readBeatsCache(): Promise<Beat[] | null> {
  if (!kvConfigured()) return null;
  try {
    const value = (await readJson(KEY, LEGACY_PATH)) as { beats?: unknown } | null;
    if (!value || !Array.isArray(value.beats) || !value.beats.length) return null;
    return value.beats as Beat[];
  } catch (error) {
    console.error("Beat-Cache nicht lesbar", error instanceof Error ? error.message : "");
    return null;
  }
}

export async function writeBeatsCache(beats: Beat[]): Promise<void> {
  if (!kvConfigured() || !beats.length) return;
  try {
    const now = Date.now();
    if (now - lastWrite < MIN_INTERVAL_MS && lastHash !== undefined) return;
    const hash = hashOf(beats);
    // Nach einem Kaltstart den gespeicherten Stand vergleichen, statt blind zu schreiben.
    if (lastHash === undefined) lastHash = (await readBeatsCache().then((b) => b && hashOf(b))) ?? "";
    if (hash === lastHash) return;
    await writeJson(KEY, { savedAt: new Date(now).toISOString(), beats });
    lastHash = hash;
    lastWrite = now;
  } catch (error) {
    console.error("Beat-Cache nicht schreibbar", error instanceof Error ? error.message : "");
  }
}

/** Nur für das Owner-Dashboard: wann der Cache zuletzt geändert wurde (null, wenn es ihn nicht gibt). */
export async function readBeatsCacheSavedAt(): Promise<string | null> {
  if (!kvConfigured()) return null;
  try {
    const value = (await readJson(KEY, LEGACY_PATH)) as { savedAt?: unknown } | null;
    return typeof value?.savedAt === "string" ? value.savedAt : null;
  } catch {
    return null;
  }
}
