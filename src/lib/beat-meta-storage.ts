import { cacheLife, cacheTag } from "next/cache";
import { get, put } from "@vercel/blob";
import { isEmptyEntry, parseBeatMeta, type BeatMetaEntry, type BeatMetaMap } from "@/lib/beat-meta";

/**
 * Server-only. Beat-Angaben als privater Blob `site/beat-meta.json` ({ [videoId]: Eintrag }).
 * Selten geschrieben (ein Speichern = ein Schreibvorgang), gelesen mit Cache + Tag "beat-meta".
 */
const PATH = "site/beat-meta.json";
const token = () => process.env.BLOB_READ_WRITE_TOKEN;

/** Direkt aus dem Speicher (Besitzer-API); wirft bei Speicherfehlern. */
export async function readBeatMetaRaw(): Promise<BeatMetaMap> {
  if (!token()) return {};
  const res = await get(PATH, { access: "private", token: token(), useCache: false });
  if (!res || res.statusCode !== 200) return {};
  try {
    return parseBeatMeta(JSON.parse(await new Response(res.stream).text()));
  } catch {
    return {};
  }
}

/** Für die Seiten: zwischengespeichert, die Besitzer-API löscht den Tag beim Speichern. */
export async function readBeatMeta(): Promise<BeatMetaMap> {
  "use cache";
  cacheTag("beat-meta");
  cacheLife("hours");
  return readBeatMetaRaw();
}

/** Einen Beat setzen (leerer Eintrag löscht ihn) und die ganze Map zurückschreiben. */
export async function writeBeatMetaEntry(id: string, entry: BeatMetaEntry): Promise<BeatMetaMap> {
  const map = await readBeatMetaRaw();
  if (isEmptyEntry(entry)) delete map[id];
  else map[id] = entry;
  await put(PATH, JSON.stringify(map), {
    access: "private",
    contentType: "application/json",
    token: token(),
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 60,
  });
  return map;
}
