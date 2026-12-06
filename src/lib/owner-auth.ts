import { createHash, timingSafeEqual } from "node:crypto";
import { SESSION_COOKIE, originAllowed, readCookie, verifySession } from "@/lib/owner-session";

export const unauthorized = () => Response.json({ error: "Passwort falsch." }, { status: 401 });

const digest = (value: string) => createHash("sha256").update(value).digest();

export const ownerSecret = () => process.env.VERFIZIERUNG ?? process.env.IDS_UPLOAD_TOKEN;

/** Passwort prüfen (zeitkonstant). Ohne gesetztes Passwort ist alles gesperrt. */
export function passwordMatches(given: string): boolean {
  const expected = ownerSecret();
  return !!expected && timingSafeEqual(digest(given), digest(expected));
}

/** Ohne Verzögerung: "Authorization: Bearer <Passwort>" oder gültiges Sitzungs-Cookie (dann mit Origin-Prüfung). */
export function hasOwnerCredentials(req: Request): boolean {
  const bearer = req.headers.get("authorization");
  if (bearer) return passwordMatches(bearer.replace(/^Bearer /, ""));
  const secret = ownerSecret();
  const cookie = readCookie(req.headers.get("cookie"), SESSION_COOKIE);
  if (!secret || !verifySession(secret, cookie)) return false;
  return originAllowed(req.method, req.headers, req.headers.get("host"));
}

/** Besitzer, per Bearer oder Cookie. Eine Ablehnung wird um 1 s verzögert (bremst Durchprobieren). */
export async function isOwner(req: Request): Promise<boolean> {
  const ok = hasOwnerCredentials(req);
  if (!ok) await new Promise((resolve) => setTimeout(resolve, 1000));
  return ok;
}
