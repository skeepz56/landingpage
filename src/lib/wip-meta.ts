import {
  AUDIO_TYPES,
  DEFAULT_STATUS,
  LYRICS_MAX,
  MAX_VERSION,
  VERSION_NOTE_MAX,
  isStatus,
  isToken,
  isVideoId,
  readCredits,
  readMarkers,
  type Credit,
  type Marker,
  type WipStatus,
  parseVersionPath,
  versionPathFor,
  type WipFormat,
} from "@/lib/wip-format";
import type { WaveformData } from "@/lib/types";

/**
 * Reine Logik rund um meta.json (keine Speicherzugriffe), damit sie sich einzeln prüfen lässt.
 *
 * Datenmodell: `versions: [{n, path, format, uploadedAt, note, duration, waveform, sizeBytes}]` und `current: n`.
 * Die Felder format, duration, waveform und sizeBytes oben in meta.json spiegeln die aktuelle Version
 * (alte Lesecodes und Tools bleiben dadurch brauchbar); uploadedAt oben ist das Datum des Tracks (erste Version).
 * Tracks ohne `versions` gelten als eine Version v1 aus den Feldern oben.
 */
export interface WipVersion {
  n: number;
  /** Blob-Pfad; fehlt bei Bestandstracks (v1) bis zum ersten Schreiben, dann sucht der Lesecode per list(). */
  path?: string;
  format: WipFormat;
  uploadedAt: string;
  note?: string;
  duration?: number;
  waveform?: WaveformData;
  sizeBytes?: number;
}

export interface WipMeta {
  slug: string;
  title: string;
  /** Datum des Tracks (erste Version), nicht der aktuellen Version */
  uploadedAt: string;
  download: boolean;
  notes?: string;
  /** false = "nur per Link" */
  listed: boolean;
  /** false = nur persönliche Links (/s/<token>) funktionieren; Standard an */
  openLink: boolean;
  /** Index der persönlichen Links, damit der Besitzer sie ohne list() sieht */
  shares: string[];
  versions: WipVersion[];
  /** Arbeitsstand; fehlt er in meta.json, gilt "arbeit" */
  status: WipStatus;
  /** YouTube-ID des fertigen Beats (nur sinnvoll bei "released") */
  releasedVideoId?: string;
  lyrics?: string;
  credits: Credit[];
  markers: Marker[];
  /** n der aktuellen Version */
  current: number;
  /** Höchste je vergebene n, damit ein gelöschter Pfad nie wiederverwendet wird (Browser-Cache) */
  lastN: number;
  // Spiegel der aktuellen Version
  format: WipFormat;
  duration?: number;
  waveform?: WaveformData;
  sizeBytes?: number;
}

function isWaveform(v: unknown): v is WaveformData {
  const w = v as WaveformData | undefined;
  return !!w && Array.isArray(w.peak) && Array.isArray(w.rms) && w.peak.length === w.rms.length;
}

const isFormat = (v: unknown): v is WipFormat => typeof v === "string" && Object.hasOwn(AUDIO_TYPES, v);
const positive = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : undefined);

function parseVersion(slug: string, value: unknown): WipVersion | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const n = v.n;
  if (typeof n !== "number" || !Number.isInteger(n) || n < 1 || n > MAX_VERSION) return null;
  if (!isFormat(v.format) || typeof v.uploadedAt !== "string") return null;
  const format = v.format;
  // Pfad nur übernehmen, wenn er exakt zu Slug, Nummer und Format passt; nie aus Dateiinhalt.
  const parsed = typeof v.path === "string" ? parseVersionPath(v.path) : null;
  const valid = parsed && parsed.slug === slug && parsed.n === n && parsed.format === format;
  return {
    n,
    // Ab v2 ist der Pfad festgelegt; nur v1 kann bei Bestandstracks eine andere Endung haben.
    path: valid ? (v.path as string) : n > 1 ? versionPathFor(slug, n, format) : undefined,
    format,
    uploadedAt: v.uploadedAt,
    note: typeof v.note === "string" && v.note.trim() ? v.note.trim().slice(0, VERSION_NOTE_MAX) : undefined,
    duration: positive(v.duration),
    waveform: isWaveform(v.waveform) ? v.waveform : undefined,
    sizeBytes: typeof v.sizeBytes === "number" ? v.sizeBytes : undefined,
  };
}

/** Aktuelle Version; current zeigt immer auf eine vorhandene. */
export const currentVersion = (m: Pick<WipMeta, "versions" | "current">): WipVersion =>
  m.versions.find((v) => v.n === m.current) ?? m.versions[m.versions.length - 1];

/** Setzt die gespiegelten Felder oben aus der aktuellen Version. */
function mirror<T extends Omit<WipMeta, "format" | "duration" | "waveform" | "sizeBytes">>(base: T): T & Pick<WipMeta, "format" | "duration" | "waveform" | "sizeBytes"> {
  const cur = currentVersion(base);
  return { ...base, format: cur.format, duration: cur.duration, waveform: cur.waveform, sizeBytes: cur.sizeBytes };
}

export function parseMeta(slug: string, value: unknown): WipMeta | null {
  if (!value || typeof value !== "object") return null;
  const m = value as Record<string, unknown>;
  if (typeof m.title !== "string" || typeof m.uploadedAt !== "string") return null;

  const seen = new Set<number>();
  let versions = (Array.isArray(m.versions) ? m.versions : [])
    .map((v) => parseVersion(slug, v))
    .filter((v): v is WipVersion => !!v && !seen.has(v.n) && !!seen.add(v.n))
    .sort((a, b) => a.n - b.n);

  if (!versions.length) {
    // Bestandstrack ohne versions: die Felder oben sind v1.
    if (!isFormat(m.format)) return null;
    versions = [
      {
        n: 1,
        format: m.format,
        uploadedAt: m.uploadedAt,
        duration: positive(m.duration),
        waveform: isWaveform(m.waveform) ? m.waveform : undefined,
        sizeBytes: typeof m.sizeBytes === "number" ? m.sizeBytes : undefined,
      },
    ];
  }
  const current = typeof m.current === "number" && versions.some((v) => v.n === m.current) ? m.current : versions[versions.length - 1].n;
  const maxN = versions[versions.length - 1].n;

  return mirror({
    slug,
    title: m.title,
    uploadedAt: m.uploadedAt,
    download: m.download === true,
    // Ältere Uploads haben das Feld nicht und bleiben sichtbar.
    listed: m.listed !== false,
    openLink: m.openLink !== false,
    shares: Array.isArray(m.shares) ? m.shares.filter(isToken) : [],
    notes: typeof m.notes === "string" ? m.notes : undefined,
    status: isStatus(m.status) ? m.status : DEFAULT_STATUS,
    releasedVideoId: isVideoId(m.releasedVideoId) ? m.releasedVideoId : undefined,
    lyrics: typeof m.lyrics === "string" && m.lyrics.trim() ? m.lyrics.slice(0, LYRICS_MAX) : undefined,
    credits: readCredits(m.credits),
    markers: readMarkers(m.markers),
    versions,
    current,
    lastN: typeof m.lastN === "number" && Number.isInteger(m.lastN) ? Math.max(m.lastN, maxN) : maxN,
  });
}

/** Zu speicherndes JSON: übrige Felder aus `raw` bleiben, Versionen und ihr Spiegel werden gesetzt. */
export function serializeVersions(raw: Record<string, unknown>, meta: WipMeta): Record<string, unknown> {
  const next: Record<string, unknown> = {
    ...raw,
    format: meta.format,
    duration: meta.duration,
    waveform: meta.waveform,
    sizeBytes: meta.sizeBytes,
    versions: meta.versions,
    current: meta.current,
    lastN: meta.lastN,
  };
  for (const key of ["duration", "waveform", "sizeBytes"]) if (next[key] === undefined) delete next[key];
  return next;
}

/** Nummer für die nächste Version; nie eine schon vergebene. */
export const nextVersionNumber = (m: Pick<WipMeta, "versions" | "lastN">): number =>
  Math.max(m.lastN, ...m.versions.map((v) => v.n)) + 1;

/**
 * Hängt eine Version an und macht sie aktuell. Gibt es die Nummer schon (wiederholter Speicheraufruf),
 * werden ihre Angaben ersetzt, Datum und aktuelle Version bleiben.
 */
export function withVersion(meta: WipMeta, version: WipVersion): WipMeta {
  const existing = meta.versions.find((v) => v.n === version.n);
  const versions = existing
    ? meta.versions.map((v) => (v.n === version.n ? { ...version, uploadedAt: existing.uploadedAt } : v))
    : [...meta.versions, version].sort((a, b) => a.n - b.n);
  return mirror({ ...meta, versions, current: existing ? meta.current : version.n, lastN: Math.max(meta.lastN, version.n) });
}

/** null, wenn es die Version nicht gibt. */
export function withCurrent(meta: WipMeta, n: number): WipMeta | null {
  return meta.versions.some((v) => v.n === n) ? mirror({ ...meta, current: n }) : null;
}

/** Ändert die Notiz einer Version; null, wenn es sie nicht gibt. */
export function withVersionNote(meta: WipMeta, n: number, note: string): WipMeta | null {
  if (!meta.versions.some((v) => v.n === n)) return null;
  return mirror({ ...meta, versions: meta.versions.map((v) => (v.n === n ? { ...v, note: note.trim() || undefined } : v)) });
}

/** null, wenn die Version fehlt, aktuell oder die letzte verbleibende ist. */
export function withoutVersion(meta: WipMeta, n: number): WipMeta | null {
  if (n === meta.current || meta.versions.length < 2 || !meta.versions.some((v) => v.n === n)) return null;
  return mirror({ ...meta, versions: meta.versions.filter((v) => v.n !== n) });
}

/** Spark-Punkte je Track für die Playlist (Standard: 60), damit nicht die ganze Waveform in jede Zeile geht. */
export function sparkline(waveform: WaveformData | undefined, points = 60): number[] | undefined {
  const peak = waveform?.peak;
  if (!peak?.length) return undefined;
  const out: number[] = [];
  for (let i = 0; i < points; i++) {
    const start = Math.floor((i * peak.length) / points);
    const end = Math.max(start + 1, Math.floor(((i + 1) * peak.length) / points));
    let max = 0;
    for (let j = start; j < end; j++) max = Math.max(max, peak[j] ?? 0);
    out.push(max);
  }
  return out;
}
