import { isOwner, unauthorized } from "@/lib/owner-auth";
import { listWip, toOwnerTrack } from "@/lib/ids-storage";

const noStore = { "Cache-Control": "no-store" };

/** Alle Tracks inklusive "nur per Link". Nur mit Passwort. */
export async function GET(req: Request) {
  if (!(await isOwner(req))) return unauthorized();
  try {
    const tracks = (await listWip()).map(toOwnerTrack);
    return Response.json({ tracks }, { headers: noStore });
  } catch (error) {
    console.error("WIP-Liste nicht ladbar", error);
    return Response.json({ error: "Liste nicht ladbar." }, { status: 500, headers: noStore });
  }
}
