import { cacheLife, cacheTag } from "next/cache";
import { get, put } from "@vercel/blob";
import { parseNow, type Now, type NowInput } from "@/lib/now-input";

/** Server-only. "Gerade dran" als privater Blob `site/now.json`; selten geschrieben, gelesen mit Cache + Tag "now". */
const PATH = "site/now.json";
const token = () => process.env.BLOB_READ_WRITE_TOKEN;

/** Direkt aus dem Speicher (Besitzer-API). null, wenn nichts gesetzt ist; wirft bei Speicherfehlern. */
export async function readNowRaw(): Promise<Now | null> {
  if (!token()) return null;
  const res = await get(PATH, { access: "private", token: token(), useCache: false });
  if (!res || res.statusCode !== 200) return null;
  try {
    return parseNow(JSON.parse(await new Response(res.stream).text()));
  } catch {
    return null;
  }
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
  await put(PATH, JSON.stringify(now), {
    access: "private",
    contentType: "application/json",
    token: token(),
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 60,
  });
  return now;
}
