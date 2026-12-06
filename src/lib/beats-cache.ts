import { createHash } from "node:crypto";
import { get, put } from "@vercel/blob";
import type { Beat } from "@/lib/types";

/**
 * Server-only. Letztes erfolgreiches Beat-Ergebnis der YouTube-Data-API im privaten Blob-Store,
 * als Rückfall, wenn die API ausfällt (vor Archiv + RSS). Schreiben kostet Advanced Operations:
 * nur bei geänderter Liste und höchstens einmal pro Stunde je Instanz.
 */
const PATH = "site/beats-cache.json";
const MIN_INTERVAL_MS = 60 * 60 * 1000;

const token = () => process.env.BLOB_READ_WRITE_TOKEN;
const hashOf = (beats: Beat[]) => createHash("sha256").update(JSON.stringify(beats)).digest("hex");

let lastHash: string | undefined;
let lastWrite = 0;

export async function readBeatsCache(): Promise<Beat[] | null> {
  if (!token()) return null;
  try {
    const res = await get(PATH, { access: "private", token: token(), useCache: false });
    if (!res || res.statusCode !== 200) return null;
    const value = JSON.parse(await new Response(res.stream).text()) as { beats?: unknown };
    if (!Array.isArray(value.beats) || !value.beats.length) return null;
    return value.beats as Beat[];
  } catch (error) {
    console.error("Beat-Cache nicht lesbar", error instanceof Error ? error.message : "");
    return null;
  }
}

export async function writeBeatsCache(beats: Beat[]): Promise<void> {
  if (!token() || !beats.length) return;
  try {
    const now = Date.now();
    if (now - lastWrite < MIN_INTERVAL_MS && lastHash !== undefined) return;
    const hash = hashOf(beats);
    // Nach einem Kaltstart den gespeicherten Stand vergleichen, statt blind zu schreiben.
    if (lastHash === undefined) lastHash = (await readBeatsCache().then((b) => b && hashOf(b))) ?? "";
    if (hash === lastHash) return;
    await put(PATH, JSON.stringify({ savedAt: new Date(now).toISOString(), beats }), {
      access: "private",
      contentType: "application/json",
      token: token(),
      addRandomSuffix: false,
      allowOverwrite: true,
      cacheControlMaxAge: 60,
    });
    lastHash = hash;
    lastWrite = now;
  } catch (error) {
    console.error("Beat-Cache nicht schreibbar", error instanceof Error ? error.message : "");
  }
}

/** Nur für das Owner-Dashboard: wann der Cache zuletzt geändert wurde (null, wenn es ihn nicht gibt). */
export async function readBeatsCacheSavedAt(): Promise<string | null> {
  if (!token()) return null;
  try {
    const res = await get(PATH, { access: "private", token: token(), useCache: false });
    if (!res || res.statusCode !== 200) return null;
    const value = JSON.parse(await new Response(res.stream).text()) as { savedAt?: unknown };
    return typeof value.savedAt === "string" ? value.savedAt : null;
  } catch {
    return null;
  }
}
