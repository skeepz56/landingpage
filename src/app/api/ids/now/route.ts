import { revalidateTag } from "next/cache";
import { isOwner, unauthorized } from "@/lib/owner-auth";
import { parseNowInput } from "@/lib/now-input";
import { readNowRaw, writeNow } from "@/lib/now-storage";

const noStore = { "Cache-Control": "no-store" };
const fail = (status: number, error: string) => Response.json({ error }, { status, headers: noStore });

/** "Gerade dran" lesen (immer frisch, nur Besitzer). */
export async function GET(req: Request) {
  if (!(await isOwner(req))) return unauthorized();
  try {
    return Response.json({ now: await readNowRaw() }, { headers: noStore });
  } catch (error) {
    console.error("Status nicht ladbar", error);
    return fail(500, "Status nicht ladbar.");
  }
}

/** "Gerade dran" speichern: { text, bpm?, slug?, hidden? }. */
export async function PUT(req: Request) {
  if (!(await isOwner(req))) return unauthorized();
  const input = parseNowInput(await req.json().catch(() => null));
  if (!input) return fail(400, "Angaben ungültig.");
  try {
    const now = await writeNow(input);
    revalidateTag("now", { expire: 0 });
    return Response.json({ now }, { headers: noStore });
  } catch (error) {
    console.error("Status speichern fehlgeschlagen", error);
    return fail(500, "Speichern fehlgeschlagen.");
  }
}
