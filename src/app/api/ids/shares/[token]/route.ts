import { isOwner, unauthorized } from "@/lib/owner-auth";
import { deleteShare, setShareRevoked, shareStatus } from "@/lib/shares";
import { isToken } from "@/lib/wip-format";

type Context = { params: Promise<{ token: string }> };

const fail = (status: number, error: string) => Response.json({ error }, { status });

/** Widerrufen oder wieder aktivieren: { revoked: boolean }. */
export async function PATCH(req: Request, { params }: Context) {
  if (!(await isOwner(req))) return unauthorized();
  const { token } = await params;
  const body = (await req.json().catch(() => null)) as { revoked?: unknown } | null;
  if (!isToken(token) || typeof body?.revoked !== "boolean") return fail(400, "Angaben ungültig.");
  try {
    const share = await setShareRevoked(token, body.revoked);
    return share ? Response.json({ share: { ...share, status: shareStatus(share) } }) : fail(404, "Link nicht gefunden.");
  } catch (error) {
    console.error("Link ändern fehlgeschlagen", error);
    return fail(500, "Speichern fehlgeschlagen.");
  }
}

/** Link endgültig löschen. */
export async function DELETE(req: Request, { params }: Context) {
  if (!(await isOwner(req))) return unauthorized();
  const { token } = await params;
  if (!isToken(token)) return fail(400, "Ungültige Kennung.");
  try {
    return (await deleteShare(token)) ? new Response(null, { status: 204 }) : fail(404, "Link nicht gefunden.");
  } catch (error) {
    console.error("Link löschen fehlgeschlagen", error);
    return fail(500, "Löschen fehlgeschlagen.");
  }
}
