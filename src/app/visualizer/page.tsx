import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Visualizer, type VisualizerSource } from "@/components/visualizer";
import { texte } from "@/content/texte";
import { beatName } from "@/lib/beat-text";
import { readWipMeta, toPublicTrack } from "@/lib/ids-storage";
import { isSlug } from "@/lib/wip-format";
import { getBeats } from "@/lib/youtube";

export const metadata: Metadata = {
  title: texte.visualizer.titel,
  description: texte.visualizer.meta,
  robots: { index: false, follow: false },
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

async function Detail({ searchParams }: Props) {
  const params = await searchParams;
  const slug = first(params.track);
  const id = first(params.beat);
  let source: VisualizerSource | undefined;
  let back = { href: "/beats", label: texte.visualizer.zurueck };
  if (slug && isSlug(slug)) {
    const meta = await readWipMeta(slug).catch(() => null);
    // Nur offene Tracks: gesperrte gibt es nur über persönliche Links.
    if (meta?.openLink) {
      source = { kind: "track", track: toPublicTrack(meta, true) };
      back = { href: `/stash/wip/${meta.slug}`, label: texte.visualizer.zurueck };
    }
  } else if (id) {
    const beat = (await getBeats()).find((b) => b.youtubeId === id);
    if (beat) {
      source = { kind: "beat", id: beat.youtubeId, title: beat.title, name: beatName(beat).name, thumbnail: beat.thumbnail, bpm: beat.bpm };
      back = { href: `/beats/${beat.slug}`, label: texte.visualizer.zurueck };
    }
  }
  if (!source) notFound();
  return <Visualizer source={source} back={back} />;
}

export default function VisualizerPage({ searchParams }: Props) {
  return (
    <main>
      <Suspense fallback={<div className="skeleton m-4 h-[80dvh]" />}>
        <Detail searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
