import { texte } from "@/content/texte";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { listPublicWip, toPublicTrack } from "@/lib/ids-storage";
import { getBeats } from "@/lib/youtube";
import { beatName, splitTitle } from "@/lib/beat-text";
import { BeatCard } from "@/components/beat-card";
import { WipPlayer } from "@/components/wip-player";
import { YouTubeEmbed } from "@/components/youtube-embed";
import { HeroTitle } from "@/components/hero-title";
import { Tapes } from "@/components/tapes";
import { LiveCard } from "@/components/live-card";
import { NowPlaying, VideoEqualizer } from "@/components/now-playing";
import { BeatNameLink } from "@/components/beat-name-link";
import { ArrowIcon } from "@/components/icons";

const shell = "mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8";
const heading = "text-[clamp(2rem,6vw,3.8rem)]";

export default async function Home() {
  const beats = await getBeats();
  const [newest, ...older] = beats;

  return (
    <main>
      <section>
        <HeroTitle lines={[texte.start.titelZeile1, texte.start.titelZeile2]} />
        <div className={`${shell} grid items-start gap-10 pb-12 lg:grid-cols-[1.05fr_0.95fr]`}>
          <div className="min-w-0">
            <p className="max-w-md text-lg text-muted">
              {texte.start.intro}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/beats" className="btn btn-lime">
                {texte.start.knopfBeats} ({beats.length})
              </Link>
              <Link href="/ids" className="btn btn-ghost">
                {texte.start.knopfWip}
              </Link>
            </div>
          </div>

          {newest ? (
            <LiveCard videoId={newest.youtubeId} className="hero-beat halo panel min-w-0 p-3 sm:p-4">
              <YouTubeEmbed videoId={newest.youtubeId} title={newest.title} thumbnail={newest.thumbnail} priority />
              <div className="flex items-end justify-between gap-4 px-1 pt-3">
                <div className="min-w-0">
                  <h2 className="break-words text-4xl">
                    <BeatNameLink id={newest.youtubeId} slug={newest.slug} name={beatName(newest).name} className="flex min-h-11 items-center hover:underline" />
                  </h2>
                  <p className="mt-1 text-sm font-bold">{texte.start.neuesterBeat}</p>
                  <NowPlaying videoId={newest.youtubeId} />
                </div>
                <VideoEqualizer videoId={newest.youtubeId} className="h-14 w-24" />
              </div>
            </LiveCard>
          ) : null}
        </div>
      </section>

      <Tapes names={beats.filter((b) => b.name || splitTitle(b.title).found).map((b) => beatName(b).name)} />

      <section aria-labelledby="beats-heading" className={`${shell} py-16`}>
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <h2 id="beats-heading" className={heading}>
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

      {/* data-nosnippet: WIP-Titel sollen nicht in Suchergebnissen auftauchen */}
      <section aria-labelledby="wip-heading" data-nosnippet="">
        <div className={`${shell} py-16`}>
          <div className="flex flex-wrap items-end justify-between gap-4 border-t-2 border-accent-3 pt-8">
            <div>
              <h2 id="wip-heading" className="text-[clamp(5rem,22vw,11rem)] leading-[0.9] text-accent-3">
                {texte.start.ueberschriftWip}
              </h2>
              <p className="mt-3 max-w-md text-muted">{texte.start.textWip}</p>
            </div>
            <Link href="/ids" className="btn btn-ghost">
              {texte.start.knopfAlleWip} <ArrowIcon />
            </Link>
          </div>
          <div className="mt-8">
            <Suspense fallback={<div className="player h-80 rounded-3xl" />}>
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
        {tracks ? texte.start.wipLeer : texte.start.wipFehler}
      </p>
    );
  }
  return <WipPlayer tracks={[toPublicTrack(tracks[0])]} />;
}
