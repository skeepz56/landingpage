import { clearedSessionCookie } from "@/lib/owner-session";

/** Löscht das Sitzungs-Cookie. */
export async function POST() {
  return new Response(null, { status: 204, headers: { "Set-Cookie": clearedSessionCookie(), "Cache-Control": "no-store" } });
}
