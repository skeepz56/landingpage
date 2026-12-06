import { openWipAudio } from "@/lib/ids-storage";

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const wantsDownload = new URL(req.url).searchParams.get("download") === "1";

  const audio = await openWipAudio(slug, wantsDownload ? null : req.headers.get("range"));
  if (!audio) return new Response("Not found", { status: 404 });
  if (wantsDownload && !audio.downloadable) {
    return new Response("Download nicht freigegeben", { status: 403 });
  }

  const headers = new Headers({
    "Content-Type": audio.contentType,
    "X-Content-Type-Options": "nosniff",
    "Content-Disposition": `${wantsDownload ? "attachment" : "inline"}; filename="${audio.filename}"`,
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, max-age=3600",
    "X-Robots-Tag": "noindex, nofollow",
  });
  if (audio.contentLength) headers.set("Content-Length", audio.contentLength);
  if (audio.contentRange) headers.set("Content-Range", audio.contentRange);

  return new Response(audio.stream, { status: audio.contentRange ? 206 : 200, headers });
}
