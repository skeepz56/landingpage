import { revalidateTag } from "next/cache";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { isOwner, unauthorized } from "@/lib/owner-auth";
import { readWipMeta, saveWipMeta, saveWipVersion, toOwnerTrack } from "@/lib/ids-storage";
import { AUDIO_TYPES, FILES_MAX, FILE_MAX_BYTES, FILE_TYPES, MAX_UPLOAD_BYTES, MAX_VERSION, VERSION_NOTE_MAX, isSlug, parseFilePath, parseVersionPath, type WipFormat } from "@/lib/wip-format";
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
        // Anhänge: ids/wip/<slug>/files/<name> (strenger Name, erlaubte Endung, höchstens 500 MB, Track muss existieren).
        const file = parseFilePath(pathname);
        if (file) {
          const meta = await readWipMeta(file.slug);
          if (!meta) throw new Error("Track fehlt.");
          if (meta.files.length >= FILES_MAX && !meta.files.some((f) => f.name === file.name)) throw new Error("Zu viele Anhänge.");
          return { allowedContentTypes: [FILE_TYPES[file.ext]], maximumSizeInBytes: FILE_MAX_BYTES, addRandomSuffix: false, allowOverwrite: true };
        }
        // Erlaubt sind nur ids/wip/<slug>/audio.<ext> (erste Version) und ids/wip/<slug>/v<n>/audio.<ext> (n >= 2).
        const parsed = parseVersionPath(pathname);
        if (!parsed) throw new Error("Ungültiger Pfad.");
        // Neue Versionen gibt es nur zu einem vorhandenen Track.
        if (parsed.n > 1 && !(await readWipMeta(parsed.slug))) throw new Error("Track fehlt.");
        return {
          allowedContentTypes: [AUDIO_TYPES[parsed.format]],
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
  const { slug, format, duration, waveform, loudness, version, note, ...rest } = (body ?? {}) as Record<string, unknown>;
  const cleanLoudness = typeof loudness === "number" && Number.isFinite(loudness) && loudness > 0 && loudness <= 2 ? loudness : undefined;
  const cleanDuration = typeof duration === "number" && Number.isFinite(duration) && duration > 0 ? duration : undefined;

  // Neue Version eines vorhandenen Tracks (n >= 2): nur Notiz, Länge und Waveform kommen mit.
  if (version !== undefined) {
    const noteText = typeof note === "string" ? note.trim() : "";
    if (
      !isSlug(slug) ||
      typeof format !== "string" || !Object.hasOwn(AUDIO_TYPES, format) ||
      typeof version !== "number" || !Number.isInteger(version) || version < 2 || version > MAX_VERSION ||
      (note !== undefined && typeof note !== "string") || noteText.length > VERSION_NOTE_MAX ||
      Object.keys(rest).length
    ) {
      return Response.json({ error: "Angaben unvollständig oder ungültig." }, { status: 400 });
    }
    try {
      const result = await saveWipVersion(slug, {
        n: version,
        format: format as WipFormat,
        note: noteText || undefined,
        duration: cleanDuration,
        waveform: cleanWaveform(waveform),
        loudness: cleanLoudness,
      });
      if ("error" in result) {
        const status = result.error === "track" ? 404 : result.error === "audio" ? 409 : 400;
        return Response.json({ error: "Version nicht gespeichert." }, { status });
      }
      revalidateTag("wip", { expire: 0 });
      return Response.json({ track: toOwnerTrack(result.meta) }, { status: 201 });
    } catch (error) {
      console.error("Version speichern fehlgeschlagen", error);
      return Response.json({ error: "Speichern fehlgeschlagen." }, { status: 500 });
    }
  }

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
      duration: cleanDuration,
      waveform: cleanWaveform(waveform),
      loudness: cleanLoudness,
    });
    if (!saved) return Response.json({ error: "Audiodatei fehlt im Speicher." }, { status: 409 });
    revalidateTag("wip", { expire: 0 });
  } catch (error) {
    console.error("Speichern fehlgeschlagen", error);
    return Response.json({ error: "Speichern fehlgeschlagen." }, { status: 500 });
  }
  return Response.json({ shareUrl: `${new URL(req.url).origin}/stash/wip/${slug}` }, { status: 201 });
}
