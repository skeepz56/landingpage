import { passwordMatches, ownerSecret } from "@/lib/owner-auth";
import { originAllowed, signSession, sessionCookie } from "@/lib/owner-session";

/** Passwort prüfen und ein HttpOnly-Sitzungs-Cookie (12 h) setzen. Das Passwort wird nicht gespeichert. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { password?: unknown } | null;
  const secret = ownerSecret();
  const ok = !!secret && originAllowed("POST", req.headers, req.headers.get("host")) && typeof body?.password === "string" && passwordMatches(body.password);
  if (!ok || !secret) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return Response.json({ error: "Passwort falsch." }, { status: 401 });
  }
  return new Response(null, { status: 204, headers: { "Set-Cookie": sessionCookie(signSession(secret)), "Cache-Control": "no-store" } });
}
