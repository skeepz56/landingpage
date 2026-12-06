import { getBeats } from "@/lib/youtube";

/**
 * Stabile Adresse /beats/v/<videoId>: echter HTTP-308 auf den aktuellen Slug (der Titel kann sich ändern).
 * Als Route Handler, weil eine Seite mit Cache Components immer mit 200 startet.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const beat = (await getBeats()).find((b) => b.youtubeId === id);
  if (!beat) return new Response("Nicht gefunden", { status: 404 });
  return Response.redirect(new URL(`/beats/${beat.slug}`, request.url), 308);
}
