import { revalidateTag } from "next/cache";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { isOwner, unauthorized } from "@/lib/owner-auth";
import { saveWipMeta } from "@/lib/ids-storage";
import { AUDIO_TYPES, MAX_UPLOAD_BYTES, formatFromName, isSlug, audioPathFor, type WipFormat } from "@/lib/wip-format";
import { parseFields } from "@/lib/wip-input";
import type { WaveformData } from "@/lib/types";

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
          // Ein neuer Versuch schreibt auf denselben Pfad, statt eine zweite Datei anzulegen.
          allowOverwrite: true,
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
  const { slug, format, duration, waveform, ...rest } = (body ?? {}) as Record<string, unknown>;
  const fields = parseFields(rest);
  if (!isSlug(slug) || typeof format !== "string" || !Object.hasOwn(AUDIO_TYPES, format) || !fields?.title) {
    return Response.json({ error: "Angaben unvollständig oder ungültig." }, { status: 400 });
  }
  try {
    const saved = await saveWipMeta({
      slug,
      title: fields.title,
      format: format as WipFormat,
      notes: fields.notes || undefined,
      download: fields.download ?? false,
      listed: fields.listed ?? true,
      duration: typeof duration === "number" && Number.isFinite(duration) && duration > 0 ? duration : undefined,
      waveform: cleanWaveform(waveform),
    });
    if (!saved) return Response.json({ error: "Audiodatei fehlt im Speicher." }, { status: 409 });
    revalidateTag("wip", { expire: 0 });
  } catch (error) {
    console.error("Speichern fehlgeschlagen", error);
    return Response.json({ error: "Speichern fehlgeschlagen." }, { status: 500 });
  }
  return Response.json({ shareUrl: `${new URL(req.url).origin}/stash/wip/${slug}` }, { status: 201 });
}
