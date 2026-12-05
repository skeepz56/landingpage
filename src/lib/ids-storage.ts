import { get, list, put } from "@vercel/blob";

/** Vercel Blob token (server-only). NICHT im Client exponieren. */
function token(): string | undefined {
  return process.env.BLOB_READ_WRITE_TOKEN;
}

export const WIP_PREFIX = "ids/wip";

export type WipFormat = "mp3" | "wav" | "aiff" | "flac" | "ogg" | "m4a" | "other";

export interface WipMeta {
  slug: string;
  title: string;
  format: WipFormat;
  mimeType?: string;
  sizeBytes?: number;
  uploadedAt: string;
  notes?: string;
  download: boolean;
  audioPath: string;
  /** per-Track-Share-Secret für Hard-Private + Shareable */
  shareSecret: string;
}

/** NUR sichere Audio-MIME-Typen – niemals client-kontrollierte `file.type`. */
const SAFE_AUDIO_MIME: Record<WipFormat, string> = {
  mp3: "audio/mpeg",
  wav: "audio/wav",
  aiff: "audio/aiff",
  flac: "audio/flac",
  ogg: "audio/ogg",
  m4a: "audio/mp4",
  other: "application/octet-stream",
};

export function safeAudioMime(format: WipFormat): string {
  return SAFE_AUDIO_MIME[format] ?? "application/octet-stream";
}

function extFor(format: WipFormat, name: string): string {
  const e = name.split(".").pop()?.toLowerCase();
  if (e && /^[a-z0-9]{1,5}$/.test(e)) return e;
  return format === "other" ? "bin" : format;
}

export function formatFromName(name: string, type: string): WipFormat {
  const e = name.split(".").pop()?.toLowerCase() ?? "";
  const t = type.toLowerCase();
  // Extension hat Vorrang; `type` nur Fallback; NICHT-audio `type` führt NIE zu aktiver Markup-Ausgabe
  if (e === "mp3" || t === "audio/mpeg" || t === "audio/mp3") return "mp3";
  if (e === "wav" || e === "wave" || t.includes("wav")) return "wav";
  if (e === "aif" || e === "aiff" || t.includes("aiff")) return "aiff";
  if (e === "flac" || t.includes("flac")) return "flac";
  if (e === "ogg" || e === "oga" || t.includes("ogg")) return "ogg";
  if (e === "m4a" || e === "mp4" || t.includes("mp4") || t.includes("m4a")) return "m4a";
  return "other";
}

/** Owner-Upload: Audio + Metadaten-JSON in PRIVATEM Blob ablegen. KEINE Datenbank. */
export async function createWip(input: {
  slug: string;
  title: string;
  file: File;
  notes?: string;
  download: boolean;
  shareSecret: string;
}): Promise<WipMeta> {
  const { slug, title, file, notes, download, shareSecret } = input;
  const format = formatFromName(file.name, file.type);
  const ext = extFor(format, file.name);
  const audioPath = `${WIP_PREFIX}/${slug}/audio.${ext}`;
  const buf = Buffer.from(await file.arrayBuffer());
  const mimeType = safeAudioMime(format); // sicherer Typ, nicht file.type

  await put(audioPath, buf, {
    access: "private",
    contentType: mimeType,
    token: token(),
    addRandomSuffix: false,
  });

  const meta: WipMeta = {
    slug,
    title,
    format,
    mimeType,
    sizeBytes: file.size,
    uploadedAt: new Date().toISOString(),
    notes,
    download,
    audioPath,
    shareSecret,
  };

  await put(`${WIP_PREFIX}/${slug}/meta.json`, JSON.stringify(meta), {
    access: "private",
    contentType: "application/json",
    token: token(),
    addRandomSuffix: false,
  });

  return meta;
}

function isWipMeta(v: unknown): v is WipMeta {
  if (!v || typeof v !== "object") return false;
  const m = v as Record<string, unknown>;
  return (
    typeof m.slug === "string" &&
    typeof m.title === "string" &&
    typeof m.format === "string" &&
    typeof m.audioPath === "string" &&
    typeof m.uploadedAt === "string" &&
    typeof m.download === "boolean"
  );
}

/** Metadaten lesen (privater Store, serverseitig, Laufzeit-validiert). */
export async function readWipMeta(slug: string): Promise<WipMeta | null> {
  try {
    const res = await get(`${WIP_PREFIX}/${slug}/meta.json`, { access: "private", token: token() });
    if (!res || res.statusCode !== 200) return null;
    const text = await new Response(res.stream).text();
    const parsed: unknown = JSON.parse(text);
    return isWipMeta(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/** Audio-Stream für den serverseitigen Proxy (privater Store). */
export async function openWipAudio(slug: string): Promise<{ stream: ReadableStream<Uint8Array>; contentType: string; audioPath: string; filename: string } | null> {
  try {
    const meta = await readWipMeta(slug);
    if (!meta) return null;
    const listed = await list({ prefix: `${WIP_PREFIX}/${slug}/`, token: token() });
    const audioPath = meta.audioPath ?? listed.blobs.find((b) => !b.pathname.endsWith("meta.json"))?.pathname;
    if (!audioPath) return null;
    const res = await get(audioPath, { access: "private", token: token() });
    if (!res || res.statusCode !== 200) return null;
    const ext = audioPath.split(".").pop()?.toLowerCase() ?? "bin";
    return {
      stream: res.stream,
      contentType: safeAudioMime(meta.format), // sicherer Typ, NICHT blob.contentType
      audioPath,
      filename: `${slug}.${ext}`,
    };
  } catch {
    return null;
  }
}



/** Alle WIP-Tracks auflisten (privater Store, serverseitig; KEINE DB; Pagination). */
export async function listWip(): Promise<WipMeta[]> {
  try {
    const blobs: { pathname: string }[] = [];
    let cursor: string | undefined;
    do {
      const page = await list({ prefix: `${WIP_PREFIX}/`, token: token(), cursor });
      blobs.push(...page.blobs);
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);

    const metaBlobs = blobs.filter((b) => b.pathname.endsWith("/meta.json"));
    const metas = await Promise.all(
      metaBlobs.map(async (b) => {
        try {
          const res = await get(b.pathname, { access: "private", token: token() });
          if (!res || res.statusCode !== 200) return null;
          const text = await new Response(res.stream).text();
          const parsed: unknown = JSON.parse(text);
          return isWipMeta(parsed) ? parsed : null;
        } catch { return null; }
      }),
    );
    return metas
      .filter((m): m is WipMeta => m !== null)
      .sort((a, b) => (a.uploadedAt < b.uploadedAt ? 1 : -1));
  } catch {
    return [];
  }
}
