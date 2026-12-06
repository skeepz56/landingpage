import { isOwner, unauthorized } from "@/lib/owner-auth";
import { listWip } from "@/lib/ids-storage";
import { readStats, statsEnabled } from "@/lib/stats";

const noStore = { "Cache-Control": "no-store" };

/** Hörzahlen aller Tracks und persönlichen Links. connected=false, wenn Upstash nicht eingerichtet ist. */
export async function GET(req: Request) {
  if (!(await isOwner(req))) return unauthorized();
  if (!statsEnabled()) return Response.json({ connected: false, tracks: {}, shares: {} }, { headers: noStore });
  try {
    const metas = await listWip();
    const stats = await readStats(
      metas.map((m) => m.slug),
      metas.flatMap((m) => m.shares),
    );
    return Response.json(stats ? { connected: true, ...stats } : { connected: false, tracks: {}, shares: {} }, { headers: noStore });
  } catch (error) {
    console.error("Statistik nicht ladbar", error);
    return Response.json({ error: "Statistik nicht ladbar." }, { status: 500, headers: noStore });
  }
}
