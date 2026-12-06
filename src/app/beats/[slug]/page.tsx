import { texte } from "@/content/texte";
import { BackLink } from "@/components/back-link";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense, ViewTransition } from "react";
import { YouTubeEmbed } from "@/components/youtube-embed";
import { LiveCard } from "@/components/live-card";
import { NowPlaying } from "@/components/now-playing";
import { BeatNameLink } from "@/components/beat-name-link";
import { ExternalIcon } from "@/components/icons";
import { JsonLd } from "@/components/json-ld";
import { siteConfig } from "@/config/site";
import { getBeats } from "@/lib/youtube";
import { resolveSlug } from "@/lib/beat-sources";
import { beatName, formatBeatDate } from "@/lib/beat-text";

type Props = { params: Promise<{ slug: string }> };

/** Alter oder unvollständiger Slug (z. B. mit Video-ID am Ende): auf die aktuelle Adresse umleiten. */
async function findBeat(slug: string) {
  const found = resolveSlug(await getBeats(), slug);
  if (found && !found.exact) permanentRedirect(`/beats/${found.beat.slug}`);
  return found?.beat;
}

export async function generateStaticParams() {
  return (await getBeats()).map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({ params }: Props) {
  const beat = await findBeat((await params).slug);
  if (!beat) notFound(); // echter 404-Status statt Soft-404
  const url = `${siteConfig.url}/beats/${beat.slug}`;
  const description = `${beat.title} – Beat von skeepz.`;
  return {
    title: beat.title,
    description,
    alternates: { canonical: url },
    openGraph: { title: beat.title, description, url },
  };
}

async function Detail({ params }: Props) {
  const { slug } = await params;
  const beats = await getBeats();
  const beat = await findBeat(slug);
  if (!beat) notFound();
  const index = beats.findIndex((b) => b.id === beat.id);
  const { name, rest } = beatName(beat);
  // Reihenfolge wie in der Liste: neueste zuerst.
  const neighbours = [
    { other: beats[index - 1], label: texte.beats.vorheriger, side: "sm:col-start-1" },
    { other: beats[index + 1], label: texte.beats.naechster, side: "sm:col-start-2 sm:row-start-1 sm:text-right" },
  ];

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "VideoObject",
          name: beat.title,
          description: `${beat.title} – Beat von ${siteConfig.name}.`,
          thumbnailUrl: beat.thumbnail.startsWith("/") ? `${siteConfig.url}${beat.thumbnail}` : beat.thumbnail,
          url: `${siteConfig.url}/beats/${beat.slug}`,
          identifier: beat.youtubeId,
          uploadDate: beat.publishedAt,
          embedUrl: `https://www.youtube-nocookie.com/embed/${beat.youtubeId}`,
        }}
      />
      <h1 className="thermal break-words text-[clamp(2.4rem,8vw,4.8rem)]">
        <ViewTransition name={`beat-name-${beat.youtubeId}`} share="morph" default="none">
          <span className="inline-block max-w-full">{name}</span>
        </ViewTransition>
      </h1>
      {rest ? <p className="mt-3 text-lg text-muted">{rest}</p> : null}
      <p className="mt-2 font-mono text-sm text-muted">
        {formatBeatDate(beat.publishedAt)}
        {beat.free ? " · „FREE“ im Titel" : ""}
      </p>
      <div className="mt-8">
        <LiveCard videoId={beat.youtubeId} className="video-frame">
          <YouTubeEmbed videoId={beat.youtubeId} title={beat.title} thumbnail={beat.thumbnail} priority hiRes />
        </LiveCard>
        <NowPlaying videoId={beat.youtubeId} />
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <a href={beat.youtubeUrl} target="_blank" rel="noopener noreferrer" className="btn btn-lime">
          {texte.beats.youtube} <ExternalIcon />
        </a>
      </div>
      <p className="mt-8 max-w-prose border-t border-line pt-4 text-sm text-muted">
        {texte.beats.hinweisFree}
      </p>
      <nav aria-label={texte.beats.weitere} className="mt-10 grid gap-6 sm:grid-cols-2">
        {neighbours.map(({ other, label, side }) =>
          other ? (
            <div key={other.id} className={`min-w-0 border-t-2 border-line-strong pt-3 ${side}`}>
              <BeatNameLink
                id={other.youtubeId}
                slug={other.slug}
                name={beatName(other).name}
                className="block min-h-11 break-words font-display text-[clamp(1.8rem,5vw,2.8rem)] leading-tight hover:text-accent-2"
              />
              <p className="text-sm text-muted">{label}</p>
            </div>
          ) : null,
        )}
      </nav>
    </>
  );
}

export default function BeatDetailPage({ params }: Props) {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <BackLink href="/beats">{texte.beats.zurueckListe}</BackLink>
      <Suspense fallback={<div className="skeleton h-96" />}>
        <Detail params={params} />
      </Suspense>
    </main>
  );
}
