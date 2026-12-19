import { cache } from "react";
import { cacheLife, cacheTag } from "next/cache";
import { BlobNotFoundError, del, get, head, list, put } from "@vercel/blob";
import { AUDIO_TYPES, SHARE_PREFIX, WIP_PREFIX, audioPathFor, filePathFor, isFileName, isSlug, versionPathFor, fileExtOf, FILE_TYPES, type WipFormat } from "@/lib/wip-format";
import type { Share } from "@/lib/shares";
import type { OwnerTrack, WaveformData, WipTrack } from "@/lib/types";
import {
  currentVersion,
  nextVersionNumber,
  parseMeta,
  serializeVersions,
  sparkline,
  fileAccess,
  withCurrent,
  withFile,
  withFileDownloadable,
  withVersion,
  withVersionNote,
  withoutFile,
  withoutVersion,
  type WipMeta,
  type WipVersion,
} from "@/lib/wip-meta";

export type { WipMeta, WipVersion };

/** Server-only. Privater Blob-Store, keine Datenbank: ids/wip/<slug>/{audio.<ext>,v<n>/audio.<ext>,meta.json} */
function token(): string | undefined {
  return process.env.BLOB_READ_WRITE_TOKEN;
}

/**
 * Nur Felder, die der Browser sehen darf. Format, Datum, Länge und Waveform gehören zur aktuellen Version.
 * Mit withVersions (Einzelseiten) kommen alle Versionen samt Waveform mit.
 */
export function toPublicTrack(m: WipMeta, withVersions = false): WipTrack {
  const cur = currentVersion(m);
  const multi = m.versions.length > 1;
  return {
    slug: m.slug,
    title: m.title,
    format: cur.format,
    uploadedAt: cur.uploadedAt,
    download: m.download,
    notes: m.notes,
    status: m.status,
    releasedVideoId: m.releasedVideoId,
    markers: m.markers.length ? m.markers : undefined,
    // Lyrics und Credits nur auf Einzelseiten, damit die Playlist schlank bleibt.
    lyrics: withVersions ? m.lyrics : undefined,
    credits: withVersions && m.credits.length ? m.credits : undefined,
    // Nur freigegebene Anhänge, nur auf Einzelseiten.
    files: withVersions && m.files.some((f) => f.downloadable) ? m.files.filter((f) => f.downloadable).map(({ name, sizeBytes }) => ({ name, sizeBytes })) : undefined,
    spark: sparkline(cur.waveform),
    duration: cur.duration,
    waveform: cur.waveform,
    version: cur.n,
    versionCount: m.versions.length,
    // Explizit angefragte Version, damit ein Wechsel der aktuellen Version nie aus dem Browser-Cache kommt.
    audioVersion: multi || cur.n !== 1 ? cur.n : undefined,
    versions: withVersions && multi
      ? m.versions.map(({ n, format, uploadedAt, note, duration, waveform, loudness }) => ({ n, format, uploadedAt, note, duration, waveform, loudness }))
      : undefined,
  };
}

/** Nur für den Besitzer. */
export function toOwnerTrack(m: WipMeta): OwnerTrack {
  const { slug, title, uploadedAt, download, notes, listed, openLink, shares, status, releasedVideoId, lyrics, credits, markers } = m;
  const cur = currentVersion(m);
  return {
    slug,
    title,
    format: cur.format,
    uploadedAt,
    download,
    notes,
    status,
    releasedVideoId,
    lyrics,
    credits,
    markers,
    duration: cur.duration,
    listed,
    openLink,
    shares,
    versions: m.versions.map(({ n, format, uploadedAt, note, duration, sizeBytes }) => ({ n, format, uploadedAt, note, duration, sizeBytes })),
    files: m.files.map(({ name, sizeBytes, downloadable }) => ({ name, sizeBytes, downloadable })),
    current: cur.n,
    nextVersion: nextVersionNumber(m),
  };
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

  // Keine Fehler verschlucken: Ein gesperrter oder gestörter Speicher (z. B. Kontingent aufgebraucht)
  // soll "Nicht erreichbar" zeigen, nicht "Noch leer". Fehlende oder unlesbare meta.json liefert
  // readRawMeta bereits als null.
  const metas = await Promise.all(slugs.map((slug) => readWipMeta(slug)));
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

/** Was in meta.json außerhalb der Versionen steht. */
const storedBase = (m: WipMeta) => ({
  slug: m.slug,
  title: m.title,
  uploadedAt: m.uploadedAt,
  download: m.download,
  notes: m.notes,
  listed: m.listed,
  openLink: m.openLink,
  shares: m.shares,
  status: m.status,
  releasedVideoId: m.releasedVideoId,
  lyrics: m.lyrics,
  credits: m.credits.length ? m.credits : undefined,
  markers: m.markers.length ? m.markers : undefined,
  files: m.files.length ? m.files : undefined,
});

/** Bestandstracks kennen den Pfad ihrer ersten Version nicht: einmal im Speicher nachsehen. */
const legacyPaths = new Map<string, string>();

async function findLegacyPath(slug: string): Promise<string | undefined> {
  const known = legacyPaths.get(slug);
  if (known) return known;
  // Bestehende Uploads können eine andere Dateiendung haben (z. B. .wave/.aif).
  const { blobs } = await list({ prefix: `${WIP_PREFIX}/${slug}/audio.`, token: token() });
  const found = blobs[0]?.pathname;
  if (found) legacyPaths.set(slug, found);
  return found;
}

/** Pfad der Audiodatei einer Version; für v1 von Bestandstracks per list() als Rückfall. */
async function versionPath(meta: WipMeta, v: WipVersion): Promise<string | undefined> {
  return v.path ?? (await findLegacyPath(meta.slug));
}

/**
 * Schreibt meta.json zu einer bereits direkt hochgeladenen Audiodatei (erste Version eines neuen Tracks).
 * Wiederholbar: ein zweiter Aufruf behält das ursprüngliche Upload-Datum.
 * Gibt false zurück, wenn die Audiodatei fehlt.
 */
export async function saveWipMeta(input: {
  slug: string;
  title: string;
  format: WipFormat;
  notes?: string;
  download: boolean;
  listed: boolean;
  duration?: number;
  waveform?: WaveformData;
  loudness?: number;
}): Promise<boolean> {
  const path = audioPathFor(input.slug, input.format);
  let sizeBytes: number;
  try {
    sizeBytes = (await head(path, { token: token() })).size;
  } catch (error) {
    if (error instanceof BlobNotFoundError) return false;
    throw error;
  }
  const previous = await readWipMeta(input.slug);
  const now = new Date().toISOString();
  const version: WipVersion = {
    n: 1,
    path,
    format: input.format,
    uploadedAt: previous?.uploadedAt ?? now,
    duration: input.duration,
    waveform: input.waveform,
    sizeBytes,
    loudness: input.loudness,
  };
  const base: WipMeta = {
    slug: input.slug,
    title: input.title,
    uploadedAt: previous?.uploadedAt ?? now,
    download: input.download,
    notes: input.notes,
    listed: input.listed,
    // Ein erneutes Speichern darf persönliche Links und die Sperre des offenen Links nicht verlieren.
    openLink: previous?.openLink ?? true,
    shares: previous?.shares ?? [],
    // Erneutes Speichern darf Status, Texte und Marker nicht verlieren.
    status: previous?.status ?? "arbeit",
    releasedVideoId: previous?.releasedVideoId,
    lyrics: previous?.lyrics,
    credits: previous?.credits ?? [],
    markers: previous?.markers ?? [],
    files: previous?.files ?? [],
    versions: previous?.versions ?? [version],
    current: previous?.current ?? 1,
    lastN: previous?.lastN ?? 1,
    format: input.format,
  };
  const meta = withVersion(base, version);
  await writeMeta(input.slug, serializeVersions(storedBase(meta), meta));
  return true;
}

export type VersionResult = { meta: WipMeta } | { error: "track" | "audio" | "version" | "invalid" };

/** Speichert und liefert die gespeicherten Daten; raw behält alle Felder, die nicht zu Versionen gehören. */
async function commitVersions(raw: Record<string, unknown>, meta: WipMeta): Promise<WipMeta> {
  await writeMeta(meta.slug, serializeVersions(raw, meta));
  return meta;
}

/**
 * Hängt eine bereits direkt hochgeladene Audiodatei als neue Version an und macht sie aktuell.
 * Wiederholbar: gibt es die Nummer schon, werden ihre Angaben ersetzt.
 */
export async function saveWipVersion(
  slug: string,
  input: { n: number; format: WipFormat; note?: string; duration?: number; waveform?: WaveformData; loudness?: number },
): Promise<VersionResult> {
  const raw = await readRawMeta(slug);
  const meta = raw ? parseMeta(slug, raw) : null;
  if (!raw || !meta) return { error: "track" };
  // Eine bereits vergebene Nummer (auch eine gelöschte) wird nie für neues Audio benutzt.
  if (input.n < 2 || (input.n <= meta.lastN && !meta.versions.some((v) => v.n === input.n))) return { error: "invalid" };
  const path = versionPathFor(slug, input.n, input.format);
  let sizeBytes: number;
  try {
    sizeBytes = (await head(path, { token: token() })).size;
  } catch (error) {
    if (error instanceof BlobNotFoundError) return { error: "audio" };
    throw error;
  }
  // Die Pfade der Bestands-v1 gleich mit festhalten, damit die Wiedergabe kein list() mehr braucht.
  const first = meta.versions[0];
  const legacy = first && !first.path ? await findLegacyPath(slug) : undefined;
  const base: WipMeta = legacy ? { ...meta, versions: meta.versions.map((v) => (v === first ? { ...v, path: legacy } : v)) } : meta;
  const next = withVersion(base, {
    n: input.n,
    path,
    format: input.format,
    uploadedAt: new Date().toISOString(),
    note: input.note?.trim() || undefined,
    duration: input.duration,
    waveform: input.waveform,
    sizeBytes,
    loudness: input.loudness,
  });
  return { meta: await commitVersions(raw, next) };
}

/** Macht eine vorhandene Version zur aktuellen. */
export async function setCurrentWipVersion(slug: string, n: number): Promise<VersionResult> {
  const raw = await readRawMeta(slug);
  const meta = raw ? parseMeta(slug, raw) : null;
  if (!raw || !meta) return { error: "track" };
  const next = withCurrent(meta, n);
  return next ? { meta: await commitVersions(raw, next) } : { error: "version" };
}

/** Ändert die Notiz einer Version. */
export async function setWipVersionNote(slug: string, n: number, note: string): Promise<VersionResult> {
  const raw = await readRawMeta(slug);
  const meta = raw ? parseMeta(slug, raw) : null;
  if (!raw || !meta) return { error: "track" };
  const next = withVersionNote(meta, n, note);
  return next ? { meta: await commitVersions(raw, next) } : { error: "version" };
}

/**
 * Löscht eine nicht aktuelle Version (Audio und Eintrag); die letzte verbleibende bleibt immer.
 * Erst der Eintrag, dann das Audio: bricht es dazwischen ab, bleibt höchstens eine unsichtbare Datei,
 * die beim Löschen des Tracks mitgeht.
 */
export async function deleteWipVersion(slug: string, n: number): Promise<VersionResult> {
  const raw = await readRawMeta(slug);
  const meta = raw ? parseMeta(slug, raw) : null;
  if (!raw || !meta) return { error: "track" };
  const target = meta.versions.find((v) => v.n === n);
  if (!target) return { error: "version" };
  const next = withoutVersion(meta, n);
  if (!next) return { error: "invalid" };
  const path = await versionPath(meta, target);
  await commitVersions(raw, next);
  if (path) await del(path, { token: token() });
  return { meta: next };
}

export type WipChanges = Partial<
  Pick<WipMeta, "title" | "notes" | "download" | "listed" | "openLink" | "status" | "releasedVideoId" | "lyrics" | "credits" | "markers">
>;

/**
 * Ändert nur die übergebenen Felder; Upload-Datum, Waveform und alles Übrige bleiben.
 * Eine leere Notiz entfernt die Notiz. null, wenn es den Track nicht gibt.
 */
export async function updateWipMeta(slug: string, changes: WipChanges): Promise<WipMeta | null> {
  const raw = await readRawMeta(slug);
  if (!raw || !parseMeta(slug, raw)) return null;
  const next: Record<string, unknown> = { ...raw, ...changes };
  // Leere Werte entfernen das Feld (rückwärtskompatibel: fehlendes Feld = Standard).
  for (const key of ["notes", "releasedVideoId", "lyrics"]) if (!next[key]) delete next[key];
  for (const key of ["credits", "markers"]) if (Array.isArray(next[key]) && !(next[key] as unknown[]).length) delete next[key];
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

/**
 * Audio-Stream aus dem privaten Store; reicht Range-Anfragen durch (Springen im Track).
 * Ohne version die aktuelle Version. null, wenn Track oder Version fehlen oder der Zugriff gesperrt ist.
 */
export async function openWipAudio(slug: string, range: string | null, share: Share | null = null, version?: number, viaTape = false) {
  const meta = await readWipMeta(slug);
  if (!meta) return null;
  // Gesperrter offener Link: nur mit gültigem persönlichem Link oder Tape genau dieses Tracks (vom Aufrufer geprüft).
  if (!meta.openLink && !share && !viaTape) return null;
  const v = version === undefined ? currentVersion(meta) : meta.versions.find((x) => x.n === version);
  if (!v) return null;
  const pathname = await versionPath(meta, v);
  if (!pathname) return null;
  const res = await get(pathname, {
    access: "private",
    token: token(),
    headers: range && /^bytes=\d*-\d*$/.test(range) ? { Range: range } : undefined,
  });
  if (!res || res.statusCode !== 200) return null;
  const name = meta.title.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(0, 80) || slug;
  return {
    stream: res.stream,
    contentType: AUDIO_TYPES[v.format],
    contentRange: res.headers.get("content-range"),
    contentLength: res.headers.get("content-length"),
    // Über einen persönlichen Link entscheidet dessen Download-Freigabe; über einen Tape gibt es nie Download.
    downloadable: share ? share.download : viaTape ? false : meta.download,
    viaShare: !!share || viaTape,
    filename: `${name}${meta.versions.length > 1 ? `_v${v.n}` : ""}.${v.format}`,
  };
}

export type FileResult = { meta: WipMeta } | { error: "track" | "file" | "invalid" | "limit" };

/** Schreibt meta.json mit den neuen Anhängen; übrige Felder aus `raw` bleiben. */
async function commitFiles(raw: Record<string, unknown>, meta: WipMeta): Promise<WipMeta> {
  await writeMeta(meta.slug, { ...raw, files: meta.files.length ? meta.files : undefined });
  return meta;
}

/**
 * Trägt einen bereits direkt hochgeladenen Anhang ein (Größe aus dem Speicher, nicht vom Browser).
 * Wiederholbar: derselbe Name ersetzt den Eintrag und behält die Freigabe. Neu hochgeladene Dateien sind nicht freigegeben.
 */
export async function addWipFile(slug: string, name: string): Promise<FileResult> {
  const ext = isFileName(name) ? fileExtOf(name) : null;
  const raw = await readRawMeta(slug);
  const meta = raw ? parseMeta(slug, raw) : null;
  if (!raw || !meta) return { error: "track" };
  if (!ext) return { error: "invalid" };
  const path = filePathFor(slug, name);
  let sizeBytes: number;
  try {
    sizeBytes = (await head(path, { token: token() })).size;
  } catch (error) {
    if (error instanceof BlobNotFoundError) return { error: "file" };
    throw error;
  }
  const next = withFile(meta, { name, path, sizeBytes, contentType: FILE_TYPES[ext] });
  return next ? { meta: await commitFiles(raw, next) } : { error: "limit" };
}

export async function setWipFileDownloadable(slug: string, name: string, downloadable: boolean): Promise<FileResult> {
  const raw = await readRawMeta(slug);
  const meta = raw ? parseMeta(slug, raw) : null;
  if (!raw || !meta) return { error: "track" };
  const next = withFileDownloadable(meta, name, downloadable);
  return next ? { meta: await commitFiles(raw, next) } : { error: "file" };
}

/** Erst der Eintrag, dann die Datei: bricht es ab, bleibt höchstens eine unsichtbare Datei (der Aufräum-Lauf findet sie). */
export async function deleteWipFile(slug: string, name: string): Promise<FileResult> {
  const raw = await readRawMeta(slug);
  const meta = raw ? parseMeta(slug, raw) : null;
  if (!raw || !meta) return { error: "track" };
  const file = meta.files.find((f) => f.name === name);
  const next = withoutFile(meta, name);
  if (!file || !next) return { error: "file" };
  await commitFiles(raw, next);
  await del(file.path, { token: token() });
  return { meta: next };
}

/** Anhang als Stream; null, wenn es ihn nicht gibt oder der Zugang nicht reicht (Aufrufer prüft Link bzw. Tape vorher). */
export async function openWipFile(slug: string, name: string, ctx: { shareDownload: boolean | null; tape: boolean }) {
  if (!isSlug(slug) || !isFileName(name)) return null;
  const meta = await readWipMeta(slug);
  const file = meta?.files.find((f) => f.name === name);
  if (!meta || !fileAccess(meta, file, ctx) || !file) return null;
  const res = await get(file.path, { access: "private", token: token() });
  if (!res || res.statusCode !== 200) return null;
  return { stream: res.stream, contentType: file.contentType, contentLength: res.headers.get("content-length"), name: file.name };
}
