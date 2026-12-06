import { revalidateTag } from "next/cache";
import { isOwner, unauthorized } from "@/lib/owner-auth";
import { isVideoId, parseBeatMetaEntry } from "@/lib/beat-meta";
import { readBeatMetaRaw, writeBeatMetaEntry } from "@/lib/beat-meta-storage";

const noStore = { "Cache-Control": "no-store" };
const fail = (status: number, error: string) => Response.json({ error }, { status, headers: noStore });

/** Alle Beat-Angaben lesen (immer frisch, nur Besitzer). */
export async function GET(req: Request) {
  if (!(await isOwner(req))) return unauthorized();
  try {
    return Response.json({ meta: await readBeatMetaRaw() }, { headers: noStore });
  } catch (error) {
    console.error("Beat-Angaben nicht ladbar", error instanceof Error ? error.message : "");
    return fail(500, "Beat-Angaben nicht ladbar.");
  }
}

/** Angaben zu einem Beat speichern: { id, entry: { bpm?, key?, moods?, series?, collaborators? } }. Leerer Eintrag löscht. */
export async function PUT(req: Request) {
  if (!(await isOwner(req))) return unauthorized();
  const body = (await req.json().catch(() => null)) as { id?: unknown; entry?: unknown } | null;
  const entry = body ? parseBeatMetaEntry(body.entry) : null;
  if (!body || !isVideoId(body.id) || !entry) return fail(400, "Angaben ungültig.");
  try {
    const map = await writeBeatMetaEntry(body.id, entry);
    revalidateTag("beat-meta", { expire: 0 });
    return Response.json({ meta: map }, { headers: noStore });
  } catch (error) {
    console.error("Beat-Angaben speichern fehlgeschlagen", error instanceof Error ? error.message : "");
    return fail(500, "Speichern fehlgeschlagen.");
  }
}
