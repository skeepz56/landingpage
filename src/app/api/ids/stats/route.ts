import { isOwner, unauthorized } from "@/lib/owner-auth";
import { listWip } from "@/lib/ids-storage";
import { readStats, statsEnabled } from "@/lib/stats";
import { listTapes } from "@/lib/tapes";

const noStore = { "Cache-Control": "no-store" };

/** Hörzahlen aller Tracks und persönlichen Links. connected=false, wenn Upstash nicht eingerichtet ist. */
export async function GET(req: Request) {
  if (!(await isOwner(req))) return unauthorized();
  if (!statsEnabled()) return Response.json({ connected: false, tracks: {}, shares: {}, tapes: {} }, { headers: noStore });
  try {
    const metas = await listWip();
    const tapes = await listTapes().catch(() => []);
    const stats = await readStats(
      metas.map((m) => m.slug),
      metas.flatMap((m) => m.shares),
      tapes.map((t) => t.id),
    );
    return Response.json(stats ? { connected: true, ...stats } : { connected: false, tracks: {}, shares: {}, tapes: {} }, { headers: noStore });
  } catch (error) {
    console.error("Statistik nicht ladbar", error);
    return Response.json({ error: "Statistik nicht ladbar." }, { status: 500, headers: noStore });
  }
}
