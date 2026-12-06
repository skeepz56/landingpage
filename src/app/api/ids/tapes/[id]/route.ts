import { isOwner, unauthorized } from "@/lib/owner-auth";
import { deleteTape, updateTape } from "@/lib/tapes";
import { parseTapeInput, tapeStatus } from "@/lib/tape-model";
import { isToken } from "@/lib/wip-format";

type Context = { params: Promise<{ id: string }> };

const fail = (status: number, error: string) => Response.json({ error }, { status });

/** Ersetzt Titel, Begrüßung, Tracks und Ablauf (gleiche Angaben wie beim Anlegen). */
export async function PATCH(req: Request, { params }: Context) {
  if (!(await isOwner(req))) return unauthorized();
  const { id } = await params;
  const input = parseTapeInput(await req.json().catch(() => null));
  if (!isToken(id) || !input) return fail(400, "Angaben ungültig.");
  try {
    const tape = await updateTape(id, input);
    return tape ? Response.json({ tape: { ...tape, status: tapeStatus(tape) } }) : fail(404, "Tape nicht gefunden.");
  } catch (error) {
    console.error("Tape ändern fehlgeschlagen", error instanceof Error ? error.message : "");
    return fail(500, "Speichern fehlgeschlagen.");
  }
}

export async function DELETE(req: Request, { params }: Context) {
  if (!(await isOwner(req))) return unauthorized();
  const { id } = await params;
  if (!isToken(id)) return fail(400, "Ungültige Kennung.");
  try {
    return (await deleteTape(id)) ? new Response(null, { status: 204 }) : fail(404, "Tape nicht gefunden.");
  } catch (error) {
    console.error("Tape löschen fehlgeschlagen", error instanceof Error ? error.message : "");
    return fail(500, "Löschen fehlgeschlagen.");
  }
}
