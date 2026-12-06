import { revalidateTag } from "next/cache";
import { isOwner, unauthorized } from "@/lib/owner-auth";
import { deleteWipVersion, setCurrentWipVersion, setWipVersionNote, toOwnerTrack, type VersionResult } from "@/lib/ids-storage";
import { MAX_VERSION, VERSION_NOTE_MAX, isSlug } from "@/lib/wip-format";

type Context = { params: Promise<{ slug: string; n: string }> };

const fail = (status: number, error: string) => Response.json({ error }, { status });

async function parse(params: Context["params"]) {
  const { slug, n } = await params;
  const num = /^[1-9]\d{0,2}$/.test(n) ? Number(n) : 0;
  return isSlug(slug) && num >= 1 && num <= MAX_VERSION ? { slug, n: num } : null;
}

function respond(result: VersionResult) {
  if ("error" in result) {
    return result.error === "invalid"
      ? fail(409, "Die aktuelle oder letzte Version lässt sich nicht löschen.")
      : fail(404, result.error === "track" ? "Track nicht gefunden." : "Version nicht gefunden.");
  }
  revalidateTag("wip", { expire: 0 });
  return Response.json({ track: toOwnerTrack(result.meta) });
}

/** `{ current: true }` macht die Version zur aktuellen, `{ note: string }` ändert ihre Notiz. */
export async function PATCH(req: Request, { params }: Context) {
  if (!(await isOwner(req))) return unauthorized();
  const target = await parse(params);
  if (!target) return fail(400, "Ungültige Angaben.");
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object" || Array.isArray(body)) return fail(400, "Angaben ungültig.");
  const keys = Object.keys(body);
  const wantsCurrent = body.current === true;
  const note = typeof body.note === "string" ? body.note.trim() : undefined;
  if (
    !keys.length ||
    keys.some((k) => k !== "current" && k !== "note") ||
    (body.current !== undefined && !wantsCurrent) ||
    (body.note !== undefined && (note === undefined || note.length > VERSION_NOTE_MAX))
  ) {
    return fail(400, "Angaben ungültig.");
  }
  try {
    let result: VersionResult | undefined;
    if (note !== undefined) result = await setWipVersionNote(target.slug, target.n, note);
    if (wantsCurrent && (!result || "meta" in result)) result = await setCurrentWipVersion(target.slug, target.n);
    return respond(result!);
  } catch (error) {
    console.error("Version ändern fehlgeschlagen", error);
    return fail(500, "Speichern fehlgeschlagen.");
  }
}

/** Löscht eine nicht aktuelle Version samt Audio. Die letzte verbleibende Version bleibt immer. */
export async function DELETE(req: Request, { params }: Context) {
  if (!(await isOwner(req))) return unauthorized();
  const target = await parse(params);
  if (!target) return fail(400, "Ungültige Angaben.");
  try {
    return respond(await deleteWipVersion(target.slug, target.n));
  } catch (error) {
    console.error("Version löschen fehlgeschlagen", error);
    return fail(500, "Löschen fehlgeschlagen.");
  }
}
