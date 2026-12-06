import { openWipFile } from "@/lib/ids-storage";
import { validShareFor } from "@/lib/shares";
import { validTapeFor } from "@/lib/tapes";
import { isFileName, isSlug, isToken } from "@/lib/wip-format";

const notFound = () => new Response("Not found", { status: 404, headers: { "X-Robots-Tag": "noindex, nofollow" } });

/**
 * Download eines freigegebenen Anhangs. Erlaubt nur, wenn die Datei freigegeben ist UND der offene Link an ist,
 * ein gültiger persönlicher Link (?k=) mit Download-Freigabe vorliegt oder ein gültiger Tape (?t=) den Track enthält.
 * Alles andere (auch "gibt es nicht") antwortet gleich mit 404.
 */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string; name: string }> }) {
  const { slug, name } = await params;
  if (!isSlug(slug) || !isFileName(name)) return notFound();
  const url = new URL(req.url);
  const k = url.searchParams.get("k");
  const t = url.searchParams.get("t");
  const share = k && isToken(k) ? await validShareFor(k, slug) : null;
  const tape = t && isToken(t) ? await validTapeFor(t, slug) : null;

  const file = await openWipFile(slug, name, { shareDownload: share ? share.download : null, tape: !!tape }).catch(() => null);
  if (!file) return notFound();

  const headers = new Headers({
    "Content-Type": file.contentType,
    "X-Content-Type-Options": "nosniff",
    "Content-Disposition": `attachment; filename="${file.name}"`,
    "Cache-Control": "private, max-age=60",
    "X-Robots-Tag": "noindex, nofollow",
  });
  if (file.contentLength) headers.set("Content-Length", file.contentLength);
  return new Response(file.stream, { status: 200, headers });
}
