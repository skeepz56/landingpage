import { isOwner, unauthorized } from "@/lib/owner-auth";
import { addWipFile, toOwnerTrack } from "@/lib/ids-storage";
import { isFileName, isSlug } from "@/lib/wip-format";

type Context = { params: Promise<{ slug: string }> };

const fail = (status: number, error: string) => Response.json({ error }, { status });

/** Trägt eine direkt hochgeladene Datei ein: { name }. Neue Anhänge sind zunächst nicht freigegeben. */
export async function POST(req: Request, { params }: Context) {
  if (!(await isOwner(req))) return unauthorized();
  const { slug } = await params;
  const body = (await req.json().catch(() => null)) as { name?: unknown } | null;
  if (!isSlug(slug) || !isFileName(body?.name)) return fail(400, "Angaben ungültig.");
  try {
    const result = await addWipFile(slug, body.name);
    if ("error" in result) {
      const status = result.error === "track" ? 404 : result.error === "file" ? 409 : result.error === "limit" ? 409 : 400;
      return fail(status, "Datei nicht gespeichert.");
    }
    return Response.json({ track: toOwnerTrack(result.meta) }, { status: 201 });
  } catch (error) {
    console.error("Anhang speichern fehlgeschlagen", error instanceof Error ? error.message : "");
    return fail(500, "Speichern fehlgeschlagen.");
  }
}
