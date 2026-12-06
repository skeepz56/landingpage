import { notFound, permanentRedirect } from "next/navigation";
import { getBeats } from "@/lib/youtube";

/** Stabile Adresse /beats/v/<videoId>: leitet auf den aktuellen Slug (der Titel kann sich ändern). */
export default async function BeatByIdPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const beat = (await getBeats()).find((b) => b.youtubeId === id);
  if (!beat) notFound();
  permanentRedirect(`/beats/${beat.slug}`);
}
