import { allowListen, recordListen, statsEnabled } from "@/lib/stats";
import { LISTEN_MARKS, type ListenMark } from "@/lib/stats-marks";
import { isSlug, isToken } from "@/lib/wip-format";

const noContent = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });

/**
 * Anonymer Hörzähler: { slug, k?, t?, m: "start" | "25" | "50" | "75" | "100" }.
 * Keine Cookies, keine IP-Speicherung (nur ein täglich wechselnder Hash für das Rate-Limit).
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { slug?: unknown; k?: unknown; t?: unknown; m?: unknown } | null;
  const mark = body?.m as ListenMark;
  const valid =
    !!body &&
    isSlug(body.slug) &&
    LISTEN_MARKS.includes(mark) &&
    (body.k === undefined || body.k === null || isToken(body.k)) &&
    (body.t === undefined || body.t === null || isToken(body.t));
  if (!valid) return Response.json({ error: "Angaben ungültig." }, { status: 400 });
  if (!statsEnabled()) return noContent();

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("x-real-ip") || "unbekannt";
  if (!(await allowListen(ip))) return Response.json({ error: "Zu viele Anfragen." }, { status: 429 });

  await recordListen(body.slug as string, mark, typeof body.k === "string" ? body.k : undefined, typeof body.t === "string" ? body.t : undefined);
  return noContent();
}
