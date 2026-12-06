import { texte } from "@/content/texte";
import { BackLink } from "@/components/back-link";
import Link from "next/link";
import { connection } from "next/server";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense, ViewTransition } from "react";
import { YouTubeEmbed } from "@/components/youtube-embed";
import { LiveCard } from "@/components/live-card";
import { NowPlaying, VideoEqualizer } from "@/components/now-playing";
import { BeatNeighbour } from "@/components/beat-neighbour";
import { BeatFacts } from "@/components/beat-facts";
import { BeatPager } from "@/components/beat-pager";
import { ArrowIcon, ExternalIcon } from "@/components/icons";
import { JsonLd } from "@/components/json-ld";
import { siteConfig } from "@/config/site";
import { getBeats } from "@/lib/youtube";
import { listPublicWip } from "@/lib/ids-storage";
import { resolveSlug } from "@/lib/beat-sources";
import { beatName, formatBeatDate } from "@/lib/beat-text";
import { collabPath, seriesPath } from "@/lib/groups";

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

/** Verweist auf die frühe Version im Stash, wenn ein öffentlicher Track auf dieses Video zeigt. */
async function EarlyVersion({ videoId }: { videoId: string }) {
  await connection();
  const found = (await listPublicWip().catch(() => [])).find((m) => m.releasedVideoId === videoId);
  if (!found) return null;
  return (
    <p>
      <Link href={`/stash/wip/${found.slug}`} className="inline-flex min-h-11 items-center gap-1 text-accent-3 underline">
        {texte.stash.fruehVersion} <ArrowIcon />
      </Link>
    </p>
  );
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
    { other: beats[index - 1], label: texte.beats.vorheriger, dir: "prev" as const, side: "sm:col-start-1" },
    { other: beats[index + 1], label: texte.beats.naechster, dir: "next" as const, side: "sm:col-start-2 sm:row-start-1" },
  ];

  return (
    <>
      <BeatPager prev={beats[index - 1]?.slug} next={beats[index + 1]?.slug} />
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
      <div className="mt-2 flex items-end justify-between gap-4">
        <p className="font-mono text-sm text-muted">
          {formatBeatDate(beat.publishedAt)}
          {beat.free ? " · „FREE“ im Titel" : ""}
        </p>
        <VideoEqualizer videoId={beat.youtubeId} className="h-12 w-20" />
      </div>
      <BeatFacts beat={beat} className="mt-2 text-sm" />
      {beat.series || beat.collaborators?.length ? (
        <p className="flex flex-wrap items-center gap-x-5 text-sm">
          {beat.series ? (
            <Link href={seriesPath(beat.series)} className="inline-flex min-h-11 items-center text-accent-3 underline">
              {texte.gruppen.serie}: {beat.series}
            </Link>
          ) : null}
          {beat.collaborators?.length ? (
            <span className="flex flex-wrap items-center gap-x-3">
              <span className="text-muted">{texte.gruppen.collabs}</span>
              {beat.collaborators.map((c) => (
                <Link key={c.name} href={collabPath(c.name)} className="inline-flex min-h-11 items-center text-accent-3 underline">
                  {c.name}
                </Link>
              ))}
            </span>
          ) : null}
        </p>
      ) : null}
      <div className="mt-8">
        <LiveCard videoId={beat.youtubeId} className="video-frame">
          <YouTubeEmbed videoId={beat.youtubeId} title={beat.title} thumbnail={beat.thumbnail} priority hiRes bpm={beat.bpm} />
        </LiveCard>
        <NowPlaying videoId={beat.youtubeId} />
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <a href={beat.youtubeUrl} target="_blank" rel="noopener noreferrer" className="btn btn-lime">
          {texte.beats.youtube} <ExternalIcon />
        </a>
        <Link href={`/visualizer?beat=${beat.youtubeId}`} className="btn btn-ghost">
          {texte.visualizer.knopf} <ArrowIcon />
        </Link>
      </div>
      <div className="mt-2">
        <Suspense fallback={null}>
          <EarlyVersion videoId={beat.youtubeId} />
        </Suspense>
      </div>
      <p className="mt-8 max-w-prose border-t border-line pt-4 text-sm text-muted">
        {texte.beats.hinweisFree}
      </p>
      <nav aria-label={texte.beats.weitere} className="mt-10 grid gap-4 sm:grid-cols-2">
        {neighbours.map(({ other, label, dir, side }) =>
          other ? (
            <div key={other.id} className={`min-w-0 ${side}`}>
              <BeatNeighbour id={other.youtubeId} slug={other.slug} name={beatName(other).name} thumbnail={other.thumbnail} label={label} dir={dir} />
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
