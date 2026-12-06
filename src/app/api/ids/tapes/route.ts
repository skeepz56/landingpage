import { isOwner, unauthorized } from "@/lib/owner-auth";
import { createTape, listTapes } from "@/lib/tapes";
import { parseTapeInput, tapeStatus } from "@/lib/tape-model";

const noStore = { "Cache-Control": "no-store" };
const fail = (status: number, error: string) => Response.json({ error }, { status, headers: noStore });

/** Alle Tapes mit Status. */
export async function GET(req: Request) {
  if (!(await isOwner(req))) return unauthorized();
  try {
    const tapes = (await listTapes()).map((t) => ({ ...t, status: tapeStatus(t) }));
    return Response.json({ tapes }, { headers: noStore });
  } catch (error) {
    console.error("Tapes nicht ladbar", error instanceof Error ? error.message : "");
    return fail(500, "Tapes nicht ladbar.");
  }
}

/** { title, greeting?, slugs, expiresAt? } legt einen Tape an. */
export async function POST(req: Request) {
  if (!(await isOwner(req))) return unauthorized();
  const input = parseTapeInput(await req.json().catch(() => null));
  if (!input) return fail(400, "Angaben ungültig.");
  try {
    const tape = await createTape(input);
    return Response.json({ tape: { ...tape, status: tapeStatus(tape) } }, { status: 201, headers: noStore });
  } catch (error) {
    console.error("Tape anlegen fehlgeschlagen", error instanceof Error ? error.message : "");
    return fail(500, "Speichern fehlgeschlagen.");
  }
}
