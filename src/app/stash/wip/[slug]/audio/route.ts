import { openWipAudio } from "@/lib/ids-storage";
import { validShareFor } from "@/lib/shares";

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const url = new URL(req.url);
  const wantsDownload = url.searchParams.get("download") === "1";
  const k = url.searchParams.get("k");
  // Persönlicher Link (?k=): nur gültig für genau diesen Track.
  const share = k ? await validShareFor(k, slug) : null;

  // Optional ?v=<n>; ohne Angabe die aktuelle Version. Zugriffsregeln gelten für alle Versionen gleich.
  const v = url.searchParams.get("v");
  if (v !== null && !/^[1-9]\d{0,2}$/.test(v)) return new Response("Not found", { status: 404 });

  const audio = await openWipAudio(slug, wantsDownload ? null : req.headers.get("range"), share, v === null ? undefined : Number(v));
  if (!audio) return new Response("Not found", { status: 404 });
  if (wantsDownload && !audio.downloadable) {
    return new Response("Download nicht freigegeben", { status: 403 });
  }

  const headers = new Headers({
    "Content-Type": audio.contentType,
    "X-Content-Type-Options": "nosniff",
    "Content-Disposition": `${wantsDownload ? "attachment" : "inline"}; filename="${audio.filename}"`,
    "Accept-Ranges": "bytes",
    // Persönliche Links sollen nach einem Widerruf schnell enden.
    "Cache-Control": audio.viaShare ? "private, max-age=60" : "private, max-age=3600",
    "X-Robots-Tag": "noindex, nofollow",
  });
  if (audio.contentLength) headers.set("Content-Length", audio.contentLength);
  if (audio.contentRange) headers.set("Content-Range", audio.contentRange);

  return new Response(audio.stream, { status: audio.contentRange ? 206 : 200, headers });
}
