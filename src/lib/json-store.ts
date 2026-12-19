import { get, list } from "@vercel/blob";
import { kvGet, kvSet } from "@/lib/kv";

/**
 * JSON-Werte in Redis mit einmaligem Rückfall auf die alte Blob-Datei (Lazy-Migration). Server-only.
 *
 * - Schlüssel vorhanden: Redis-Wert, kein Blob-Zugriff.
 * - Schlüssel fehlt: einmal die alte Blob-Datei lesen, nach Redis schreiben (nur wenn noch nichts da ist) und zurückgeben.
 *   Ein Blob-Fehler (z. B. gesperrter Store) wird WEITERGEWORFEN, nie als "leer" behandelt.
 * - Gibt es die Blob-Datei wirklich nicht (404), merkt sich Redis NONE ("geprüft, nicht vorhanden"),
 *   damit der Normalbetrieb keine Blob-Zugriffe braucht.
 * - Gelöschtes: GONE verhindert, dass eine noch vorhandene Blob-Datei den Eintrag wieder auferstehen lässt.
 */
export const NONE = "null";
export const GONE = "gone";

const blobToken = () => process.env.BLOB_READ_WRITE_TOKEN;

/** Ergebnis von Redis: undefined = unbekannt (Schlüssel fehlt), null = nicht vorhanden, sonst der Wert. */
export function decodeStored(raw: string | null): unknown | null | undefined {
  if (raw === null) return undefined;
  if (raw === NONE || raw === GONE) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/** Liest die alte Blob-Datei als JSON. undefined = es gibt sie nicht (404); wirft bei Speicherfehlern. */
export async function readBlobJson(path: string): Promise<unknown | undefined> {
  const res = await get(path, { access: "private", token: blobToken(), useCache: false });
  if (!res || res.statusCode !== 200) return undefined;
  try {
    return JSON.parse(await new Response(res.stream).text());
  } catch {
    return undefined;
  }
}

/** negativeTtl: Sekunden, nach denen "nicht vorhanden" erneut geprüft wird (für beliebige, von außen erratbare Schlüssel). */
export async function readJson(key: string, blobPath: string, opts: { negativeTtl?: number } = {}): Promise<unknown | null> {
  const stored = decodeStored(await kvGet(key));
  if (stored !== undefined) return stored;
  if (!blobToken()) return null;
  const legacy = await readBlobJson(blobPath);
  if (legacy === undefined) {
    await kvSet(key, NONE, { nx: true, ex: opts.negativeTtl });
    return null;
  }
  // nx: eine zwischenzeitlich geschriebene, neuere Fassung bleibt unangetastet.
  await kvSet(key, JSON.stringify(legacy), { nx: true });
  return legacy;
}

export async function writeJson(key: string, value: unknown): Promise<void> {
  await kvSet(key, JSON.stringify(value));
}

/** Grabstein statt Löschen, damit eine noch vorhandene Blob-Datei nicht wieder eingelesen wird. */
export async function removeJson(key: string): Promise<void> {
  await kvSet(key, GONE);
}

export const shareKey = (token: string) => `share:${token}`;

/** Alle Blobs unter einem Präfix (nur für Übernahme, Bestands-Index und Aufräumen: das ist eine Advanced Operation je Seite). */
export async function listAllBlobs(prefix: string): Promise<{ pathname: string }[]> {
  const out: { pathname: string }[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix, token: blobToken(), cursor });
    out.push(...page.blobs.map((b) => ({ pathname: b.pathname })));
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return out;
}
