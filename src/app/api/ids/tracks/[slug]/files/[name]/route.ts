import { isOwner, unauthorized } from "@/lib/owner-auth";
import { deleteWipFile, setWipFileDownloadable, toOwnerTrack } from "@/lib/ids-storage";
import { isFileName, isSlug } from "@/lib/wip-format";

type Context = { params: Promise<{ slug: string; name: string }> };

const fail = (status: number, error: string) => Response.json({ error }, { status });

/** { downloadable: boolean } gibt den Anhang für Hörer frei oder zieht die Freigabe zurück. */
export async function PATCH(req: Request, { params }: Context) {
  if (!(await isOwner(req))) return unauthorized();
  const { slug, name } = await params;
  const body = (await req.json().catch(() => null)) as { downloadable?: unknown } | null;
  if (!isSlug(slug) || !isFileName(name) || typeof body?.downloadable !== "boolean") return fail(400, "Angaben ungültig.");
  try {
    const result = await setWipFileDownloadable(slug, name, body.downloadable);
    return "error" in result ? fail(404, "Datei nicht gefunden.") : Response.json({ track: toOwnerTrack(result.meta) });
  } catch (error) {
    console.error("Anhang ändern fehlgeschlagen", error instanceof Error ? error.message : "");
    return fail(500, "Speichern fehlgeschlagen.");
  }
}

export async function DELETE(req: Request, { params }: Context) {
  if (!(await isOwner(req))) return unauthorized();
  const { slug, name } = await params;
  if (!isSlug(slug) || !isFileName(name)) return fail(400, "Ungültige Kennung.");
  try {
    const result = await deleteWipFile(slug, name);
    return "error" in result ? fail(404, "Datei nicht gefunden.") : Response.json({ track: toOwnerTrack(result.meta) });
  } catch (error) {
    console.error("Anhang löschen fehlgeschlagen", error instanceof Error ? error.message : "");
    return fail(500, "Löschen fehlgeschlagen.");
  }
}
