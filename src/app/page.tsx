import { texte } from "@/content/texte";
import Link from "next/link";
import { Suspense, type CSSProperties } from "react";
import { connection } from "next/server";
import { listPublicWip, toPublicTrack } from "@/lib/ids-storage";
import { getBeats } from "@/lib/youtube";
import { beatName, splitTitle } from "@/lib/beat-text";
import { BeatCard } from "@/components/beat-card";
import { WipPlayer } from "@/components/wip-player";
import { YouTubeEmbed } from "@/components/youtube-embed";
import { HeroTitle } from "@/components/hero-title";
import { Tapes } from "@/components/tapes";
import { NowCard } from "@/components/now-card";
import { StatsBand } from "@/components/stats-band";
import { UpcomingCard } from "@/components/upcoming-card";
import { RadioButton } from "@/components/radio";
import { LiveCard } from "@/components/live-card";
import { NowPlaying, VideoEqualizer } from "@/components/now-playing";
import { BeatNameLink } from "@/components/beat-name-link";
import { ArrowIcon } from "@/components/icons";
import { JsonLd } from "@/components/json-ld";
import { siteConfig } from "@/config/site";

const shell = "mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8";
const heading = "text-[clamp(2rem,6vw,3.8rem)]";
/** Gleichmäßiger vertikaler Rhythmus zwischen den Sektionen. */
const rhythm = "py-14 sm:py-20";
/** Gestaffeltes Hero-Intro: je 60 ms später (siehe .intro in globals.css). */
const intro = (step: number) => ({ "--i": step }) as CSSProperties;

export default async function Home() {
  const beats = await getBeats();
  const [newest, ...older] = beats;

  return (
    <main>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Person", name: siteConfig.name, url: siteConfig.url, sameAs: [siteConfig.youtubeChannelUrl] }} />
      <section>
        <HeroTitle lines={[texte.start.titelZeile1, texte.start.titelZeile2]} />
        <div className={`${shell} grid items-center gap-8 mt-8 pb-14 sm:mt-12 sm:pb-20 lg:mt-16 lg:grid-cols-[minmax(0,24rem)_minmax(0,29rem)] lg:justify-center lg:gap-14`}>
          <div className="min-w-0">
            <p className="intro max-w-md text-lg text-pretty text-muted" style={intro(0)}>
              {texte.start.intro}
            </p>
            <div className="intro mt-5 flex flex-wrap gap-3" style={intro(1)}>
              <Link href="/beats" className="btn btn-lime">
                {texte.start.knopfBeats} ({beats.length})
              </Link>
              <Link href="/stash" className="btn btn-ghost">
                {texte.start.knopfStash}
              </Link>
              <RadioButton items={beats.map((b) => ({ id: b.youtubeId, title: beatName(b).name, bpm: b.bpm }))} />
            </div>
            <Suspense fallback={null}>
              <NowCard step={3} />
            </Suspense>
            <Suspense fallback={null}>
              <UpcomingCard beats={beats} step={4} />
            </Suspense>
          </div>

          {newest ? (
            <LiveCard videoId={newest.youtubeId} className="hero-beat intro halo panel min-w-0 p-2.5 sm:p-3" style={intro(2)}>
              <YouTubeEmbed videoId={newest.youtubeId} title={newest.title} thumbnail={newest.thumbnail} priority hero bpm={newest.bpm} />
              <div className="flex items-end justify-between gap-4 px-1 pt-3">
                <div className="min-w-0">
                  <h2 className="break-words text-3xl">
                    <BeatNameLink id={newest.youtubeId} slug={newest.slug} name={beatName(newest).name} className="flex min-h-11 items-center hover:underline" />
                  </h2>
                  <p className="mt-1 text-sm font-bold">{texte.start.neuesterBeat}</p>
                  <NowPlaying videoId={newest.youtubeId} />
                </div>
                <VideoEqualizer videoId={newest.youtubeId} className="h-12 w-20" />
              </div>
            </LiveCard>
          ) : null}
        </div>
      </section>

      <Tapes names={beats.filter((b) => b.name || splitTitle(b.title).found).slice(0, 30).map((b) => beatName(b).name)} />

      <Suspense fallback={null}>
        <StatsBand beats={beats} />
      </Suspense>

      <section aria-labelledby="beats-heading" className={`${shell} ${rhythm}`}>
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 sm:mb-10">
          <h2 id="beats-heading" className={`${heading} heat-in`}>
            {texte.start.ueberschriftBeats}
          </h2>
          <Link href="/beats" className="btn btn-ghost">
            {texte.start.knopfBeats} <ArrowIcon />
          </Link>
        </div>
        <ul className="grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {older.slice(0, 3).map((beat) => (
            <li key={beat.id}>
              <BeatCard beat={beat} />
            </li>
          ))}
        </ul>
      </section>

      {/* data-nosnippet: Stash-Titel sollen nicht in Suchergebnissen auftauchen */}
      <section aria-labelledby="stash-heading" data-nosnippet="">
        <div className={`${shell} ${rhythm}`}>
          <div className="flex flex-wrap items-end justify-between gap-4 border-t-2 border-accent-3 pt-8">
            <div>
              <h2 id="stash-heading" className={`${heading} heat-in heat-in-peach text-accent-3`}>
                {texte.start.ueberschriftStash}
              </h2>
              <p className="mt-3 max-w-md text-muted">{texte.start.textStash}</p>
            </div>
            <Link href="/stash" className="btn btn-ghost">
              {texte.start.knopfAlleStash} <ArrowIcon />
            </Link>
          </div>
          <div className="mt-8 sm:mt-10">
            <Suspense fallback={<div className="skeleton h-80" />}>
              <LatestWip />
            </Suspense>
          </div>
        </div>
      </section>

    </main>
  );
}

async function LatestWip() {
  await connection();
  const tracks = await listPublicWip().catch((error) => {
    console.error("WIP-Liste nicht ladbar", error);
    return null;
  });
  if (!tracks?.length) {
    return (
      <p className="player p-6 text-muted">
        {tracks ? texte.start.stashLeer : texte.start.stashFehler}
      </p>
    );
  }
  return <WipPlayer tracks={[toPublicTrack(tracks[0])]} />;
}
