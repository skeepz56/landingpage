import { texte } from "@/content/texte";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { YouTubeEmbed } from "@/components/youtube-embed";
import { ExternalIcon } from "@/components/icons";
import { siteConfig } from "@/config/site";
import { getBeats } from "@/lib/youtube";
import { formatBeatDate, splitTitle } from "@/lib/beat-text";

type Props = { params: Promise<{ slug: string }> };

const findBeat = async (slug: string) => (await getBeats()).find((b) => b.slug === slug);

export async function generateStaticParams() {
  return (await getBeats()).map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({ params }: Props) {
  const beat = await findBeat((await params).slug);
  if (!beat) return {};
  const url = `${siteConfig.url}/beats/${beat.slug}`;
  const description = `${beat.title} – Beat von skeepz.`;
  return {
    title: beat.title,
    description,
    alternates: { canonical: url },
    openGraph: { title: beat.title, description, url, images: ["/opengraph-image"] },
  };
}

async function Detail({ params }: Props) {
  const beat = await findBeat((await params).slug);
  if (!beat) notFound();
  const { name, rest } = splitTitle(beat.title);

  return (
    <>
      <h1 className="thermal break-words text-[clamp(2.4rem,8vw,4.8rem)]">{name}</h1>
      {rest ? <p className="mt-3 text-lg text-muted">{rest}</p> : null}
      <p className="mt-2 font-mono text-sm text-muted">
        {formatBeatDate(beat.publishedAt)}
        {beat.free ? " · „FREE“ im Titel" : ""}
      </p>
      <div className="mt-8">
        <YouTubeEmbed videoId={beat.youtubeId} title={beat.title} thumbnail={beat.thumbnail} priority />
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <a href={beat.youtubeUrl} target="_blank" rel="noopener noreferrer" className="btn btn-lime">
          {texte.beats.youtube} <ExternalIcon />
        </a>
      </div>
      <p className="mt-8 max-w-prose border-t border-line pt-4 text-sm text-muted">
        {texte.beats.hinweisFree}
      </p>
    </>
  );
}

export default function BeatDetailPage({ params }: Props) {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <Link href="/beats" className="mb-6 inline-flex min-h-11 items-center text-muted underline hover:text-ink">
        Alle Beats
      </Link>
      <Suspense fallback={<div className="player h-96 rounded-3xl" />}>
        <Detail params={params} />
      </Suspense>
    </main>
  );
}
