import { isOwner, unauthorized } from "@/lib/owner-auth";
import { createShare, listShares, parseShareInput, shareStatus } from "@/lib/shares";
import { isSlug } from "@/lib/wip-format";

type Context = { params: Promise<{ slug: string }> };

const fail = (status: number, error: string) => Response.json({ error }, { status });
const noStore = { "Cache-Control": "no-store" };

/** Persönliche Links eines Tracks mit Status. Nur mit Passwort. */
export async function GET(req: Request, { params }: Context) {
  if (!(await isOwner(req))) return unauthorized();
  const { slug } = await params;
  if (!isSlug(slug)) return fail(400, "Ungültige Kennung.");
  try {
    const shares = (await listShares(slug)).map((s) => ({ ...s, status: shareStatus(s) }));
    return Response.json({ shares }, { headers: noStore });
  } catch (error) {
    console.error("Links nicht ladbar", error);
    return fail(500, "Links nicht ladbar.");
  }
}

/** Neuen persönlichen Link anlegen: { label, expiresAt?, download? }. */
export async function POST(req: Request, { params }: Context) {
  if (!(await isOwner(req))) return unauthorized();
  const { slug } = await params;
  if (!isSlug(slug)) return fail(400, "Ungültige Kennung.");
  const input = parseShareInput(await req.json().catch(() => null));
  if (!input) return fail(400, "Angaben ungültig.");
  try {
    const share = await createShare(slug, input);
    if (!share) return fail(404, "Track nicht gefunden.");
    return Response.json({ share: { ...share, status: shareStatus(share) } }, { status: 201, headers: noStore });
  } catch (error) {
    console.error("Link anlegen fehlgeschlagen", error);
    return fail(500, "Speichern fehlgeschlagen.");
  }
}
