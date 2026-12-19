import { revalidateTag } from "next/cache";
import { isOwner, unauthorized } from "@/lib/owner-auth";
import { migrateAll } from "@/lib/migrate";

export const maxDuration = 60;

const noStore = { "Cache-Control": "no-store" };

/**
 * Einmalige, wiederholbare Übernahme der alten Blob-JSON-Dateien nach Redis (nur Besitzer).
 * Braucht einen erreichbaren Blob-Store; überschreibt keine neueren Redis-Daten.
 */
export async function POST(req: Request) {
  if (!(await isOwner(req))) return unauthorized();
  try {
    const result = await migrateAll();
    for (const tag of ["wip", "now", "upcoming", "beat-meta"]) revalidateTag(tag, { expire: 0 });
    return Response.json(result, { headers: noStore });
  } catch (error) {
    console.error("Übernahme fehlgeschlagen", error instanceof Error ? error.message : "Fehler");
    return Response.json({ error: "Übernahme fehlgeschlagen." }, { status: 500, headers: noStore });
  }
}
