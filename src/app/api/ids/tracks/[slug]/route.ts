import { revalidateTag } from "next/cache";
import { isOwner, unauthorized } from "@/lib/owner-auth";
import { deleteWip, toOwnerTrack, updateWipMeta } from "@/lib/ids-storage";
import { isSlug } from "@/lib/wip-format";
import { parseFields } from "@/lib/wip-input";

type Context = { params: Promise<{ slug: string }> };

const fail = (status: number, error: string) => Response.json({ error }, { status });

/** Titel, Notiz, Download und Sichtbarkeit ändern. */
export async function PATCH(req: Request, { params }: Context) {
  if (!(await isOwner(req))) return unauthorized();
  const { slug } = await params;
  if (!isSlug(slug)) return fail(400, "Ungültige Kennung.");
  const changes = parseFields(await req.json().catch(() => null));
  if (!changes || !Object.keys(changes).length) return fail(400, "Angaben ungültig.");
  try {
    const meta = await updateWipMeta(slug, changes);
    if (meta) revalidateTag("wip", { expire: 0 });
    return meta ? Response.json({ track: toOwnerTrack(meta) }) : fail(404, "Track nicht gefunden.");
  } catch (error) {
    console.error("Ändern fehlgeschlagen", error);
    return fail(500, "Speichern fehlgeschlagen.");
  }
}

/** Track löschen. Mit ?verwaist=1 nur Reste eines abgebrochenen Uploads. */
export async function DELETE(req: Request, { params }: Context) {
  if (!(await isOwner(req))) return unauthorized();
  const { slug } = await params;
  if (!isSlug(slug)) return fail(400, "Ungültige Kennung.");
  try {
    const result = await deleteWip(slug, new URL(req.url).searchParams.get("verwaist") === "1");
    if (result === "deleted") revalidateTag("wip", { expire: 0 });
    if (result === "missing") return fail(404, "Track nicht gefunden.");
    if (result === "exists") return fail(409, "Der Track ist bereits gespeichert.");
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("Löschen fehlgeschlagen", error);
    return fail(500, "Löschen fehlgeschlagen.");
  }
}
