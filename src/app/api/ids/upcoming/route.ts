import { revalidateTag } from "next/cache";
import { isOwner, unauthorized } from "@/lib/owner-auth";
import { parseUpcomingInput } from "@/lib/upcoming";
import { readUpcomingRaw, writeUpcoming } from "@/lib/upcoming-storage";

const noStore = { "Cache-Control": "no-store" };
const fail = (status: number, error: string) => Response.json({ error }, { status, headers: noStore });

/** „Demnächst“ lesen (immer frisch, nur Besitzer). */
export async function GET(req: Request) {
  if (!(await isOwner(req))) return unauthorized();
  try {
    return Response.json({ upcoming: await readUpcomingRaw() }, { headers: noStore });
  } catch (error) {
    console.error("Demnächst nicht ladbar", error instanceof Error ? error.message : "");
    return fail(500, "Demnächst nicht ladbar.");
  }
}

/** „Demnächst“ speichern: { items: [{ id, name, date, slug? }] }, höchstens 10. */
export async function PUT(req: Request) {
  if (!(await isOwner(req))) return unauthorized();
  const body = (await req.json().catch(() => null)) as { items?: unknown } | null;
  const items = body ? parseUpcomingInput(body.items) : null;
  if (!items) return fail(400, "Angaben ungültig.");
  try {
    const upcoming = await writeUpcoming(items);
    revalidateTag("upcoming", { expire: 0 });
    return Response.json({ upcoming }, { headers: noStore });
  } catch (error) {
    console.error("Demnächst speichern fehlgeschlagen", error instanceof Error ? error.message : "");
    return fail(500, "Speichern fehlgeschlagen.");
  }
}
