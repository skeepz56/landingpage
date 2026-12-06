import { cache } from "react";
import { cacheLife, cacheTag } from "next/cache";
import { BlobNotFoundError, del, get, head, list, put } from "@vercel/blob";
import { AUDIO_TYPES, SHARE_PREFIX, WIP_PREFIX, audioPathFor, isSlug, isToken, type WipFormat } from "@/lib/wip-format";
import type { Share } from "@/lib/shares";
import type { OwnerTrack, WaveformData, WipTrack } from "@/lib/types";

/** Server-only. Privater Blob-Store, keine Datenbank: ids/wip/<slug>/{audio.*,meta.json} */
function token(): string | undefined {
  return process.env.BLOB_READ_WRITE_TOKEN;
}

export interface WipMeta extends WipTrack {
  format: WipFormat;
  /** false = "nur per Link" */
  listed: boolean;
  /** false = nur persönliche Links (/s/<token>) funktionieren; Standard an */
  openLink: boolean;
  /** Index der persönlichen Links, damit der Besitzer sie ohne list() sieht */
  shares: string[];
  sizeBytes?: number;
  audioPath: string;
}

function isWaveform(v: unknown): v is WaveformData {
  const w = v as WaveformData | undefined;
  return !!w && Array.isArray(w.peak) && Array.isArray(w.rms) && w.peak.length === w.rms.length;
}

function parseMeta(slug: string, value: unknown): WipMeta | null {
  if (!value || typeof value !== "object") return null;
  const m = value as Record<string, unknown>;
  if (typeof m.title !== "string" || typeof m.uploadedAt !== "string") return null;
  if (typeof m.format !== "string" || !Object.hasOwn(AUDIO_TYPES, m.format)) return null;
  const format = m.format as WipFormat;
  return {
    slug,
    title: m.title,
    format,
    uploadedAt: m.uploadedAt,
    download: m.download === true,
    // Ältere Uploads haben das Feld nicht und bleiben sichtbar.
    listed: m.listed !== false,
    openLink: m.openLink !== false,
    shares: Array.isArray(m.shares) ? m.shares.filter(isToken) : [],
    notes: typeof m.notes === "string" ? m.notes : undefined,
    duration: typeof m.duration === "number" ? m.duration : undefined,
    waveform: isWaveform(m.waveform) ? m.waveform : undefined,
    sizeBytes: typeof m.sizeBytes === "number" ? m.sizeBytes : undefined,
    // Pfad aus Slug + Format abgeleitet, nie aus Dateiinhalt übernommen.
    audioPath: audioPathFor(slug, format),
  };
}

/** Nur Felder, die der Browser sehen darf. */
export function toPublicTrack(m: WipMeta): WipTrack {
  const { slug, title, format, uploadedAt, download, notes, duration, waveform } = m;
  return { slug, title, format, uploadedAt, download, notes, duration, waveform };
}

/** Nur für den Besitzer. */
export function toOwnerTrack(m: WipMeta): OwnerTrack {
  const { slug, title, format, uploadedAt, download, notes, duration, listed, openLink, shares } = m;
  return { slug, title, format, uploadedAt, download, notes, duration, listed, openLink, shares };
}

const metaPath = (slug: string) => `${WIP_PREFIX}/${slug}/meta.json`;

/** Gespeichertes JSON unverändert; null, wenn es fehlt oder unlesbar ist. */
export async function readRawMeta(slug: string): Promise<Record<string, unknown> | null> {
  if (!isSlug(slug) || !token()) return null;
  // useCache: false, sonst zeigt der CDN-Cache nach Bearbeiten oder Löschen noch den alten Stand.
  const res = await get(metaPath(slug), { access: "private", token: token(), useCache: false });
  if (!res || res.statusCode !== 200) return null;
  try {
    const value: unknown = JSON.parse(await new Response(res.stream).text());
    return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export async function writeMeta(slug: string, value: object): Promise<void> {
  await put(metaPath(slug), JSON.stringify(value), {
    access: "private",
    contentType: "application/json",
    token: token(),
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 60,
  });
}

/** Pro Anfrage nur einmal lesen: Detailseite und Metadaten teilen sich meta.json. */
export const readWipMeta = cache(async (slug: string): Promise<WipMeta | null> => {
  return parseMeta(slug, await readRawMeta(slug));
});

/**
 * Alle WIPs inklusive "nur per Link", neueste zuerst. Nur für den Besitzer;
 * für Besucher listPublicWip() benutzen.
 * Wirft bei Speicherfehlern, damit "leer" nie "kaputt" bedeutet.
 */
export async function listWip(): Promise<WipMeta[]> {
  if (!token()) throw new Error("BLOB_READ_WRITE_TOKEN fehlt");
  const slugs: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: `${WIP_PREFIX}/`, token: token(), cursor });
    for (const blob of page.blobs) {
      const match = blob.pathname.match(/^ids\/wip\/([^/]+)\/meta\.json$/);
      if (match) slugs.push(match[1]);
    }
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);

  const metas = await Promise.all(slugs.map((slug) => readWipMeta(slug).catch(() => null)));
  return metas
    .filter((m): m is WipMeta => m !== null)
    .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
}

/**
 * Was Besucher in Listen sehen dürfen: ohne "nur per Link".
 * Zwischengespeichert; die schreibenden Routen unter /api/ids löschen den Tag "wip".
 */
export async function listPublicWip(): Promise<WipMeta[]> {
  "use cache";
  cacheTag("wip");
  cacheLife("minutes");
  return (await listWip()).filter((m) => m.listed && m.openLink);
}

/**
 * Schreibt meta.json zu einer bereits direkt hochgeladenen Audiodatei.
 * Wiederholbar: ein zweiter Aufruf behält das ursprüngliche Upload-Datum.
 * Gibt false zurück, wenn die Audiodatei fehlt.
 */
export async function saveWipMeta(
  input: Omit<WipMeta, "audioPath" | "sizeBytes" | "uploadedAt" | "shares" | "openLink">,
): Promise<boolean> {
  const audioPath = audioPathFor(input.slug, input.format);
  let sizeBytes: number;
  try {
    sizeBytes = (await head(audioPath, { token: token() })).size;
  } catch (error) {
    if (error instanceof BlobNotFoundError) return false;
    throw error;
  }
  const previous = await readWipMeta(input.slug);
  const meta: WipMeta = {
    ...input,
    // Ein erneutes Speichern darf persönliche Links und die Sperre des offenen Links nicht verlieren.
    openLink: previous?.openLink ?? true,
    shares: previous?.shares ?? [],
    audioPath,
    sizeBytes,
    uploadedAt: previous?.uploadedAt ?? new Date().toISOString(),
  };
  await writeMeta(input.slug, meta);
  return true;
}

export type WipChanges = Partial<Pick<WipMeta, "title" | "notes" | "download" | "listed" | "openLink">>;

/**
 * Ändert nur die übergebenen Felder; Upload-Datum, Waveform und alles Übrige bleiben.
 * Eine leere Notiz entfernt die Notiz. null, wenn es den Track nicht gibt.
 */
export async function updateWipMeta(slug: string, changes: WipChanges): Promise<WipMeta | null> {
  const raw = await readRawMeta(slug);
  if (!raw || !parseMeta(slug, raw)) return null;
  const next: Record<string, unknown> = { ...raw, ...changes };
  if (!next.notes) delete next.notes;
  await writeMeta(slug, next);
  return parseMeta(slug, next);
}

/**
 * Löscht alle Dateien eines Tracks. Mit onlyOrphan nur Reste eines abgebrochenen Uploads
 * (Audio ohne meta.json), nie einen fertig gespeicherten Track.
 */
export async function deleteWip(slug: string, onlyOrphan = false): Promise<"deleted" | "missing" | "exists"> {
  if (!isSlug(slug)) return "missing";
  if (!token()) throw new Error("BLOB_READ_WRITE_TOKEN fehlt");
  const paths: string[] = [];
  let cursor: string | undefined;
  do {
    // Der Schrägstrich am Ende begrenzt das Löschen auf genau diesen Ordner.
    const page = await list({ prefix: `${WIP_PREFIX}/${slug}/`, token: token(), cursor });
    paths.push(...page.blobs.map((b) => b.pathname));
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);

  if (!paths.length) return "missing";
  const meta = metaPath(slug);
  if (onlyOrphan && paths.includes(meta)) return "exists";
  // Persönliche Links des Tracks gehen mit (sonst blieben Tokens ohne Track zurück).
  const shares = paths.includes(meta) ? ((await readWipMeta(slug).catch(() => null))?.shares ?? []) : [];
  if (shares.length) await del(shares.map((t) => `${SHARE_PREFIX}/${t}.json`), { token: token() });
  // Erst Audio, dann meta.json: bricht es dazwischen ab, steht der Track noch in der Liste
  // und lässt sich erneut löschen, statt unsichtbare Dateien zu hinterlassen.
  const files = paths.filter((p) => p !== meta);
  if (files.length) await del(files, { token: token() });
  if (paths.includes(meta)) await del(meta, { token: token() });
  return "deleted";
}

/** Audio-Stream aus dem privaten Store; reicht Range-Anfragen durch (Springen im Track). */
export async function openWipAudio(slug: string, range: string | null, share: Share | null = null) {
  const meta = await readWipMeta(slug);
  if (!meta) return null;
  // Gesperrter offener Link: nur mit gültigem persönlichem Link genau dieses Tracks (vom Aufrufer geprüft).
  if (!meta.openLink && !share) return null;
  // Bestehende Uploads können eine andere Dateiendung haben (z. B. .wave/.aif).
  const { blobs } = await list({ prefix: `${WIP_PREFIX}/${slug}/audio.`, token: token() });
  const pathname = blobs[0]?.pathname;
  if (!pathname) return null;
  const res = await get(pathname, {
    access: "private",
    token: token(),
    headers: range && /^bytes=\d*-\d*$/.test(range) ? { Range: range } : undefined,
  });
  if (!res || res.statusCode !== 200) return null;
  return {
    stream: res.stream,
    contentType: AUDIO_TYPES[meta.format],
    contentRange: res.headers.get("content-range"),
    contentLength: res.headers.get("content-length"),
    // Über einen persönlichen Link entscheidet dessen Download-Freigabe.
    downloadable: share ? share.download : meta.download,
    viaShare: !!share,
    filename: `${meta.title.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(0, 80) || slug}.${meta.format}`,
  };
}
