import { upload } from "@vercel/blob/client";
import { ApiError, authHeaders, errorKind, ownerFetch } from "@/lib/owner-api";
import { AUDIO_TYPES, MAX_UPLOAD_BYTES, formatFromName, type WipFormat } from "@/lib/wip-format";

/** Client: Direkt-Upload einer Audiodatei in den privaten Blob-Store (Token von POST /api/ids/upload). */
export async function uploadAudioFile(opts: {
  path: string;
  file: File;
  format: WipFormat;
  secret: string;
  onProgress?: (percent: number) => void;
}): Promise<void> {
  const { format, ...rest } = opts;
  return uploadBlobFile({ ...rest, contentType: AUDIO_TYPES[format] });
}

/** Wie uploadAudioFile für beliebige erlaubte Pfade (z. B. Anhänge unter ids/wip/<id>/files/). */
export async function uploadBlobFile(opts: {
  path: string;
  file: File;
  contentType: string;
  secret: string;
  onProgress?: (percent: number) => void;
}): Promise<void> {
  const { path, file, contentType, secret, onProgress } = opts;
  try {
    await upload(path, file, {
      access: "private",
      handleUploadUrl: "/api/ids/upload",
      contentType,
      headers: authHeaders(secret),
      multipart: file.size > 8 * 1024 * 1024,
      onUploadProgress: ({ percentage }) => onProgress?.(Math.round(percentage)),
    });
  } catch (error) {
    console.error(error);
    // Die Blob-Bibliothek nennt keinen Status, darum beim eigenen Server nachfragen.
    await ownerFetch("/api/ids/tracks", secret).catch((check) => {
      if (errorKind(check) === "passwort" || errorKind(check) === "netz") throw check;
    });
    throw new ApiError(!navigator.onLine || error instanceof TypeError ? "netz" : "speicher");
  }
}

/** Kennzeichnet eine Datei, die sich nicht hochladen lässt: Format, leer oder zu groß. */
export function audioFileProblem(file: File): "format" | "leer" | "zuGross" | undefined {
  if (!formatFromName(file.name)) return "format";
  if (!file.size) return "leer";
  if (file.size > MAX_UPLOAD_BYTES) return "zuGross";
}
