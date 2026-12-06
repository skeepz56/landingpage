import { isSlug } from "@/lib/wip-format";
import type { Stat } from "@/lib/stats-marks";

/** Reine Logik für das Owner-Dashboard und das Aufräumen verwaister Uploads (keine Speicherzugriffe, testbar). */

/** Plays gesamt und die meistgehörten Tracks (Gleichstand: neuere zuerst bleibt der Reihenfolge der Liste überlassen). */
export function playSummary(tracks: { slug: string; title: string }[], stats: Record<string, Stat | undefined>, top = 5) {
  const rows = tracks.map((t) => ({ slug: t.slug, title: t.title, plays: stats[t.slug]?.plays ?? 0 }));
  return {
    total: rows.reduce((sum, r) => sum + r.plays, 0),
    top: rows.filter((r) => r.plays > 0).sort((a, b) => b.plays - a.plays).slice(0, top),
  };
}

/** Summe aller Versionen und Anhänge. */
export const storageBytes = (tracks: { versions: { sizeBytes?: number }[]; files?: { sizeBytes: number }[] }[]): number =>
  tracks.reduce(
    (sum, t) => sum + t.versions.reduce((s, v) => s + (v.sizeBytes ?? 0), 0) + (t.files ?? []).reduce((s, f) => s + f.sizeBytes, 0),
    0,
  );

export function countBy<T extends string>(values: T[]): Record<T, number> {
  const out = {} as Record<T, number>;
  for (const v of values) out[v] = (out[v] ?? 0) + 1;
  return out;
}

/**
 * Quelle des Beat-Imports, soweit ohne Nebenwirkung erkennbar: mit API-Schlüssel kommt die Liste von der YouTube-Data-API
 * (bei Ausfall aus dem Cache `site/beats-cache.json`, das lässt sich von außen nicht unterscheiden), ohne Schlüssel aus Archiv + RSS.
 * `cacheSavedAt` ist der Zeitpunkt der letzten Änderung des Caches (er wird nur bei geänderter Liste geschrieben).
 */
export function beatImportStatus(hasKey: boolean, cacheSavedAt: string | null): { source: "api" | "rss"; cacheSavedAt: string | null } {
  return { source: hasKey ? "api" : "rss", cacheSavedAt: hasKey ? cacheSavedAt : null };
}

/* ---------- verwaiste Uploads ---------- */

export interface BlobInfo {
  pathname: string;
  size: number;
  uploadedAt: string | Date;
}

/** Was meta.json zu einem Track weiß: bekannte Pfade; `legacyV1`, wenn der Pfad der ersten Version fehlt (Bestandstrack). */
export interface KnownTrack {
  paths: Set<string>;
  legacyV1: boolean;
}

/** null = es gibt keine meta.json; "keep" = meta.json vorhanden, aber nicht lesbar (nichts anfassen). */
export type TrackState = KnownTrack | "keep" | null;

/** Frische Dateien gehören evtl. zu einem laufenden Upload (Audio liegt vor meta.json): nie anfassen. */
export const ORPHAN_MIN_AGE_MS = 60 * 60 * 1000;

const WIP_BLOB = /^ids\/wip\/([^/]+)\/(.+)$/;

/**
 * Audio- und Anhang-Blobs, die zu keinem Track gehören (Slug ohne meta.json) oder in keiner Version/keinem Anhang vorkommen.
 * meta.json selbst, unbekannte Ordner (kein UUID-Slug), frische Dateien und Tracks mit unlesbarer meta.json bleiben unberührt.
 */
export function findOrphans(blobs: BlobInfo[], tracks: Map<string, TrackState>, now = Date.now()): BlobInfo[] {
  return blobs.filter((blob) => {
    const m = blob.pathname.match(WIP_BLOB);
    if (!m || !isSlug(m[1]) || m[2] === "meta.json") return false;
    if (now - new Date(blob.uploadedAt).getTime() < ORPHAN_MIN_AGE_MS) return false;
    const state = tracks.get(m[1]);
    if (state === "keep") return false;
    if (!state) return true;
    if (state.paths.has(blob.pathname)) return false;
    // Bestands-v1: Endung unbekannt (z. B. .wave), Pfad liegt direkt im Ordner.
    if (state.legacyV1 && /^audio\.[a-z0-9]+$/.test(m[2])) return false;
    return true;
  });
}
