import { hasOwnerCredentials } from "@/lib/owner-auth";

/** Gibt es eine gültige Anmeldung (Cookie)? Ohne Verzögerung, damit die Seite beim Laden nachfragen kann. */
export async function GET(req: Request) {
  const ok = hasOwnerCredentials(req);
  return Response.json({ ok }, { status: ok ? 200 : 401, headers: { "Cache-Control": "no-store" } });
}
