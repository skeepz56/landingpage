import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { isOwner } from "@/lib/owner-auth";
import { saveWipMeta } from "@/lib/ids-storage";
import { AUDIO_TYPES, MAX_UPLOAD_BYTES, formatFromName, isSlug, audioPathFor } from "@/lib/wip-format";
import type { WaveformData } from "@/lib/types";

const unauthorized = () => Response.json({ error: "Passwort falsch." }, { status: 401 });

/**
 * Schritt 1: kurzlebiges Upload-Token ausstellen. Die Datei geht danach direkt vom Browser
 * in den Blob-Store (Vercel-Funktionen nehmen höchstens 4,5 MB Body an).
 */
export async function POST(req: Request) {
  if (!(await isOwner(req))) return unauthorized();
  try {
    const body = (await req.json()) as HandleUploadBody;
    const result = await handleUpload({
      body,
      request: req,
      token: process.env.BLOB_READ_WRITE_TOKEN,
      onBeforeGenerateToken: async (pathname) => {
        const [, slug] = pathname.match(/^ids\/wip\/([^/]+)\/audio\.[a-z0-9]+$/) ?? [];
        const format = formatFromName(pathname);
        if (!isSlug(slug) || !format || pathname !== audioPathFor(slug, format)) {
          throw new Error("Ungültiger Pfad.");
        }
        return {
          allowedContentTypes: [AUDIO_TYPES[format]],
          maximumSizeInBytes: MAX_UPLOAD_BYTES,
          addRandomSuffix: false,
        };
      },
    });
    return Response.json(result);
  } catch (error) {
    console.error("Upload-Token fehlgeschlagen", error);
    return Response.json({ error: "Upload nicht möglich." }, { status: 400 });
  }
}

function cleanWaveform(value: unknown): WaveformData | undefined {
  const w = value as WaveformData | undefined;
  const ok = (a: unknown) =>
    Array.isArray(a) && a.length > 0 && a.length <= 4000 && a.every((n) => Number.isInteger(n) && n >= 0 && n <= 255);
  return w && ok(w.peak) && ok(w.rms) && w.peak.length === w.rms.length
    ? { peak: w.peak, rms: w.rms }
    : undefined;
}

/** Schritt 2: Titel, Notizen und Waveform speichern; erst dann erscheint der Track in der Liste. */
export async function PUT(req: Request) {
  if (!(await isOwner(req))) return unauthorized();
  const body = await req.json().catch(() => null);
  const format = typeof body?.format === "string" ? formatFromName(`x.${body.format}`) : null;
  const title = typeof body?.title === "string" ? body.title.trim().slice(0, 200) : "";
  if (!isSlug(body?.slug) || !format || !title) {
    return Response.json({ error: "Angaben unvollständig." }, { status: 400 });
  }
  try {
    await saveWipMeta({
      slug: body.slug,
      title,
      format,
      notes: typeof body.notes === "string" ? body.notes.trim().slice(0, 1000) || undefined : undefined,
      download: body.download === true,
      duration: Number.isFinite(body.duration) && body.duration > 0 ? body.duration : undefined,
      waveform: cleanWaveform(body.waveform),
    });
  } catch (error) {
    console.error("Speichern fehlgeschlagen", error);
    return Response.json({ error: "Speichern fehlgeschlagen." }, { status: 500 });
  }
  return Response.json({ shareUrl: `${new URL(req.url).origin}/ids/wip/${body.slug}` }, { status: 201 });
}
