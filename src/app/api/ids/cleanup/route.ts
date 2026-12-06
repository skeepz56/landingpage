import { isOwner, unauthorized } from "@/lib/owner-auth";
import { deleteBlobs, scanOrphans } from "@/lib/cleanup";

const noStore = { "Cache-Control": "no-store" };
const fail = (status: number, error: string) => Response.json({ error }, { status, headers: noStore });

/**
 * Verwaiste Uploads unter ids/wip/ (Audio oder Anhänge ohne meta.json bzw. ohne Eintrag in einer Version/einem Anhang).
 * Ohne Body: nur Vorschau (Anzahl, Größe). Mit { confirm: true }: sucht erneut und löscht, nie anhand von Angaben des Browsers.
 */
export async function POST(req: Request) {
  if (!(await isOwner(req))) return unauthorized();
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown> | null;
  if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).some((k) => k !== "confirm") || (body.confirm !== undefined && typeof body.confirm !== "boolean")) {
    return fail(400, "Angaben ungültig.");
  }
  try {
    const orphans = await scanOrphans();
    const bytes = orphans.reduce((sum, b) => sum + b.size, 0);
    if (body.confirm !== true) {
      return Response.json({ count: orphans.length, bytes, sample: orphans.slice(0, 20).map((b) => b.pathname) }, { headers: noStore });
    }
    await deleteBlobs(orphans.map((b) => b.pathname));
    return Response.json({ deleted: orphans.length, bytes }, { headers: noStore });
  } catch (error) {
    console.error("Aufräumen fehlgeschlagen", error instanceof Error ? error.message : "");
    return fail(500, "Aufräumen fehlgeschlagen.");
  }
}
