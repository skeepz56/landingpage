import { createWip } from "@/lib/ids-storage";


const MAX_BYTES = 50 * 1024 * 1024; // 50 MB Grenze
const ALLOWED = new Set([
  "audio/mpeg", "audio/mp3", "audio/wav", "audio/x-wav", "audio/wave",
  "audio/aiff", "audio/x-aiff", "audio/flac", "audio/x-flac", "audio/ogg",
  "audio/mp4", "audio/m4a", "audio/x-m4a", "application/octet-stream", "",
]);

/** Nur Owner: Authorization: Bearer <IDS_UPLOAD_TOKEN>. KEINE öffentliche Upload-Funktion. */
function authorized(req: Request): boolean {
  const expected = process.env.VERFIZIERUNG ?? process.env.IDS_UPLOAD_TOKEN;
  if (!expected) return false; // ohne gesetztes Token ist Upload komplett aus
  const header = req.headers.get("authorization") ?? "";
  return header === `Bearer ${expected}`;
}

export async function POST(req: Request) {
  if (!authorized(req)) {
    return Response.json({ error: "Nicht autorisiert. Nur Owner mit Verfizierung." }, { status: 401 });
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return Response.json({ error: "BLOB_READ_WRITE_TOKEN nicht konfiguriert." }, { status: 503 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return Response.json({ error: "Multipart-Form-Data erwartet." }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return Response.json({ error: "Feld 'file' (Audio) erforderlich." }, { status: 400 });
  }
  if (file.size <= 0) return Response.json({ error: "Leere Datei." }, { status: 400 });
  if (file.size > MAX_BYTES) return Response.json({ error: "Datei zu groß (max. 50 MB)." }, { status: 413 });

  const type = (file.type || "").toLowerCase();
  const nameOk = /\.(mp3|wav|wave|aif|aiff|flac|ogg|oga|m4a|mp4)$/i.test(file.name);
  if (!(ALLOWED.has(type) || nameOk)) {
    return Response.json({ error: `Audio-Typ nicht erlaubt: ${file.type || file.name}` }, { status: 415 });
  }

  const rawTitle = form.get("title");
  const title = (typeof rawTitle === "string" && rawTitle.trim()) ? rawTitle.trim().slice(0, 200) : file.name.replace(/\.[^.]+$/, "");
  const notes = typeof form.get("notes") === "string" ? (form.get("notes") as string).slice(0, 1000) : undefined;
  const download = form.get("download") !== "false";

  const slug = crypto.randomUUID(); // unerratbar
  const shareSecret = crypto.randomUUID(); // per-Track-Share-Key

  try {
    const meta = await createWip({ slug, title, file, notes, download, shareSecret });
    const origin = new URL(req.url).origin;
    return Response.json(
      {
        slug: meta.slug,
        // Öffentlich hörbar/teilbar; kein Share-Secret mehr im Link.
        shareUrl: `${origin}/ids/wip/${meta.slug}`,
        // keine Token-/Storage-URLs zurückgeben
      },
      { status: 201 },
    );
  } catch {
    return Response.json({ error: "Upload fehlgeschlagen." }, { status: 500 });
  }
}
