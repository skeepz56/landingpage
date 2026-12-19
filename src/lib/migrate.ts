import { kvGet, kvSadd, kvSet } from "@/lib/kv";
import { GONE, NONE, listAllBlobs, readBlobJson, shareKey } from "@/lib/json-store";
import { WIP_INDEX_KEY, WIP_INDEX_READY_KEY, metaKey } from "@/lib/ids-storage";
import { SHARE_PREFIX, WIP_PREFIX, isSlug, isToken } from "@/lib/wip-format";
import { serializeVersions, parseMeta } from "@/lib/wip-meta";
import { TAPE_INDEX_PATH, TAPE_PREFIX } from "@/lib/tape-model";

/**
 * Einmalige (wiederholbare) Übernahme aller alten Blob-JSON-Dateien nach Redis. Server-only.
 * Überschreibt nie neuere Redis-Daten: vorhandene Werte und Grabsteine bleiben, es wird nur Fehlendes ergänzt.
 */
export interface MigrateResult {
  tracks: { copied: number; kept: number; pathsFilled: number };
  shares: { copied: number; kept: number };
  tapes: { copied: number; kept: number };
  site: { copied: number; kept: number; absent: number };
}

const SITE: [string, string][] = [
  ["site:now", "site/now.json"],
  ["site:upcoming", "site/upcoming.json"],
  ["site:beat-meta", "site/beat-meta.json"],
  ["site:beats-cache", "site/beats-cache.json"],
];

/** "kept": in Redis steht schon etwas (auch ein Grabstein); "absent": es gibt auch im Blob nichts. */
async function copyKey(key: string, path: string, transform?: (value: unknown) => unknown): Promise<"copied" | "kept" | "absent"> {
  const current = await kvGet(key);
  if (current !== null && current !== NONE) return "kept";
  const legacy = await readBlobJson(path);
  if (legacy === undefined) return "absent";
  const value = JSON.stringify(transform ? transform(legacy) : legacy);
  // NONE ("geprüft, nicht vorhanden") darf ersetzt werden, alles andere nicht.
  const written = current === NONE ? (await kvSet(key, value), true) : await kvSet(key, value, { nx: true });
  return written ? "copied" : "kept";
}

async function inChunks<T>(items: T[], size: number, fn: (item: T) => Promise<void>): Promise<void> {
  for (let i = 0; i < items.length; i += size) await Promise.all(items.slice(i, i + size).map(fn));
}

export async function migrateAll(): Promise<MigrateResult> {
  const result: MigrateResult = {
    tracks: { copied: 0, kept: 0, pathsFilled: 0 },
    shares: { copied: 0, kept: 0 },
    tapes: { copied: 0, kept: 0 },
    site: { copied: 0, kept: 0, absent: 0 },
  };

  // Tracks: Meta samt fehlendem Pfad der ersten Version (Bestands-Uploads kennen ihn nicht).
  const wipBlobs = (await listAllBlobs(`${WIP_PREFIX}/`)).map((b) => b.pathname);
  const slugs = wipBlobs.map((p) => p.match(/^ids\/wip\/([^/]+)\/meta\.json$/)?.[1]).filter((s): s is string => !!s && isSlug(s));
  const audioOf = (slug: string) => wipBlobs.find((p) => p.startsWith(`${WIP_PREFIX}/${slug}/audio.`));

  const withPath = (slug: string, raw: unknown): unknown => {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return raw;
    const meta = parseMeta(slug, raw as Record<string, unknown>);
    const first = meta?.versions[0];
    const path = audioOf(slug);
    if (!meta || !first || first.path || !path) return raw;
    result.tracks.pathsFilled++;
    return serializeVersions(raw as Record<string, unknown>, { ...meta, versions: meta.versions.map((v) => (v === first ? { ...v, path } : v)) });
  };

  await inChunks(slugs, 8, async (slug) => {
    const key = metaKey(slug);
    const outcome = await copyKey(key, `${WIP_PREFIX}/${slug}/meta.json`, (legacy) => withPath(slug, legacy));
    if (outcome === "copied") result.tracks.copied++;
    else if (outcome === "kept") {
      result.tracks.kept++;
      // Schon in Redis: nur einen fehlenden v1-Pfad ergänzen, sonst nichts anfassen.
      const current = await kvGet(key);
      if (current && current !== NONE && current !== GONE) {
        try {
          const raw: unknown = JSON.parse(current);
          const filled = withPath(slug, raw);
          if (filled !== raw) await kvSet(key, JSON.stringify(filled));
        } catch {
          /* unlesbar: unverändert lassen */
        }
      }
    }
    if ((await kvGet(key)) !== GONE) await kvSadd(WIP_INDEX_KEY, slug);
  });
  await kvSet(WIP_INDEX_READY_KEY, new Date().toISOString());

  // Persönliche Links
  const tokens = (await listAllBlobs(`${SHARE_PREFIX}/`))
    .map((b) => b.pathname.match(/^ids\/shares\/([^/]+)\.json$/)?.[1])
    .filter((t): t is string => !!t && isToken(t));
  await inChunks(tokens, 8, async (token) => {
    const o = await copyKey(shareKey(token), `${SHARE_PREFIX}/${token}.json`);
    if (o === "copied") result.shares.copied++;
    else if (o === "kept") result.shares.kept++;
  });

  // Tapes samt Index
  const tapeIds = (await listAllBlobs(`${TAPE_PREFIX}/`))
    .map((b) => b.pathname.match(/^ids\/tapes\/([^/]+)\.json$/)?.[1])
    .filter((t): t is string => !!t && isToken(t));
  await inChunks(tapeIds, 8, async (id) => {
    const o = await copyKey(`tape:${id}`, `${TAPE_PREFIX}/${id}.json`);
    if (o === "copied") result.tapes.copied++;
    else if (o === "kept") result.tapes.kept++;
  });
  const idx = await copyKey("tape:index", TAPE_INDEX_PATH);
  if (idx === "copied") result.tapes.copied++;
  else if (idx === "kept") result.tapes.kept++;

  // Seiteninhalte
  for (const [key, path] of SITE) result.site[await copyKey(key, path)]++;
  return result;
}
