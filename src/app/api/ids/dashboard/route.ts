import { isOwner, unauthorized } from "@/lib/owner-auth";
import { readBeatsCacheSavedAt } from "@/lib/beats-cache";
import { beatImportStatus, countBy } from "@/lib/dashboard";
import { readShare, shareStatus } from "@/lib/shares";
import { listTapes } from "@/lib/tapes";
import { tapeStatus } from "@/lib/tape-model";
import { isToken } from "@/lib/wip-format";

const noStore = { "Cache-Control": "no-store" };
const MAX_TOKENS = 1000;

/**
 * Zahlen für das Dashboard, die nicht in der Track-Liste stehen. Der Browser nennt die Link-Tokens aus seiner Liste,
 * damit hier kein list() nötig ist (nur einfache Lesezugriffe).
 */
export async function POST(req: Request) {
  if (!(await isOwner(req))) return unauthorized();
  const body = (await req.json().catch(() => null)) as { tokens?: unknown } | null;
  const tokens = body?.tokens;
  if (!Array.isArray(tokens) || tokens.length > MAX_TOKENS || !tokens.every(isToken)) {
    return Response.json({ error: "Angaben ungültig." }, { status: 400, headers: noStore });
  }
  try {
    const [shares, tapes, savedAt] = await Promise.all([
      Promise.all(tokens.map((t) => readShare(t).catch(() => null))),
      listTapes().catch(() => []),
      readBeatsCacheSavedAt(),
    ]);
    return Response.json(
      {
        shares: countBy(shares.flatMap((s) => (s ? [shareStatus(s)] : []))),
        tapes: countBy(tapes.map((t) => tapeStatus(t))),
        beats: beatImportStatus(!!process.env.YOUTUBE_API_KEY?.trim(), savedAt),
      },
      { headers: noStore },
    );
  } catch (error) {
    console.error("Dashboard nicht ladbar", error instanceof Error ? error.message : "");
    return Response.json({ error: "Dashboard nicht ladbar." }, { status: 500, headers: noStore });
  }
}
