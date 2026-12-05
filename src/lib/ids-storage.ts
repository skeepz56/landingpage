import { get, head, list, put } from "@vercel/blob";
import { AUDIO_TYPES, WIP_PREFIX, audioPathFor, isSlug, type WipFormat } from "@/lib/wip-format";
import type { WaveformData, WipTrack } from "@/lib/types";

/** Server-only. Privater Blob-Store, keine Datenbank: ids/wip/<slug>/{audio.*,meta.json} */
function token(): string | undefined {
  return process.env.BLOB_READ_WRITE_TOKEN;
}

export interface WipMeta extends WipTrack {
  format: WipFormat;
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

export async function readWipMeta(slug: string): Promise<WipMeta | null> {
  if (!isSlug(slug) || !token()) return null;
  const res = await get(`${WIP_PREFIX}/${slug}/meta.json`, { access: "private", token: token() });
  if (!res || res.statusCode !== 200) return null;
  try {
    return parseMeta(slug, JSON.parse(await new Response(res.stream).text()));
  } catch {
    return null;
  }
}

/** Alle WIPs, neueste zuerst. Wirft bei Speicherfehlern, damit "leer" nie "kaputt" bedeutet. */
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

/** Schreibt meta.json zu einer bereits direkt hochgeladenen Audiodatei. */
export async function saveWipMeta(
  input: Omit<WipMeta, "audioPath" | "sizeBytes" | "uploadedAt">,
): Promise<void> {
  const audioPath = audioPathFor(input.slug, input.format);
  const blob = await head(audioPath, { token: token() }); // wirft, wenn die Datei fehlt
  const meta: WipMeta = {
    ...input,
    audioPath,
    sizeBytes: blob.size,
    uploadedAt: new Date().toISOString(),
  };
  await put(`${WIP_PREFIX}/${input.slug}/meta.json`, JSON.stringify(meta), {
    access: "private",
    contentType: "application/json",
    token: token(),
    addRandomSuffix: false,
  });
}

/** Audio-Stream aus dem privaten Store; reicht Range-Anfragen durch (Springen im Track). */
export async function openWipAudio(slug: string, range: string | null) {
  const meta = await readWipMeta(slug);
  if (!meta) return null;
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
    downloadable: meta.download,
    filename: `${meta.title.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(0, 80) || slug}.${meta.format}`,
  };
}
