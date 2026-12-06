import { createHash, timingSafeEqual } from "node:crypto";

export const unauthorized = () => Response.json({ error: "Passwort falsch." }, { status: 401 });

const digest = (value: string) => createHash("sha256").update(value).digest();

/** Prüft "Authorization: Bearer <Passwort>". Ohne gesetztes Passwort ist alles gesperrt. */
export async function isOwner(req: Request): Promise<boolean> {
  const expected = process.env.VERFIZIERUNG ?? process.env.IDS_UPLOAD_TOKEN;
  const given = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  const ok = !!expected && timingSafeEqual(digest(given), digest(expected));
  // Bremst Durchprobieren; ersetzt kein langes Passwort.
  if (!ok) await new Promise((resolve) => setTimeout(resolve, 1000));
  return ok;
}
