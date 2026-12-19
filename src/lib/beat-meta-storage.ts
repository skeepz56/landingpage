import { cacheLife, cacheTag } from "next/cache";
import { kvConfigured } from "@/lib/kv";
import { readJson, writeJson } from "@/lib/json-store";
import { isEmptyEntry, parseBeatMeta, type BeatMetaEntry, type BeatMetaMap } from "@/lib/beat-meta";

/**
 * Server-only. Beat-Angaben in Redis (`site:beat-meta`, früher Blob `site/beat-meta.json`) ({ [videoId]: Eintrag }).
 * Selten geschrieben (ein Speichern = ein Schreibvorgang), gelesen mit Cache + Tag "beat-meta".
 */
const KEY = "site:beat-meta";
const LEGACY_PATH = "site/beat-meta.json";

/** Direkt aus dem Speicher (Besitzer-API); wirft bei Speicherfehlern. */
export async function readBeatMetaRaw(): Promise<BeatMetaMap> {
  if (!kvConfigured()) return {};
  return parseBeatMeta(await readJson(KEY, LEGACY_PATH));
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
  await writeJson(KEY, map);
  return map;
}
