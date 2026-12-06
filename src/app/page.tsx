import { texte } from "@/content/texte";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { listPublicWip, toPublicTrack } from "@/lib/ids-storage";
import { getBeats } from "@/lib/youtube";
import { beatName } from "@/lib/beat-text";
import { BeatCard } from "@/components/beat-card";
import { WipPlayer } from "@/components/wip-player";
import { YouTubeEmbed } from "@/components/youtube-embed";
import { ArrowIcon } from "@/components/icons";

const shell = "mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8";
const heading = "text-[clamp(2rem,6vw,3.8rem)]";
const bars = [40, 72, 55, 90, 64, 100, 48, 82, 60, 95, 38, 70];

export default async function Home() {
  const beats = await getBeats();
  const [newest, ...older] = beats;

  return (
    <main>
      <section>
        <div className={`${shell} grid items-center gap-10 py-12 lg:grid-cols-[1.05fr_0.95fr] lg:py-20`}>
          <div className="min-w-0">
            <h1 className="text-[clamp(2.7rem,11vw,4.8rem)] uppercase">
              {texte.start.titelZeile1}
              <br />
              <span className="thermal">{texte.start.titelZeile2}</span>
            </h1>
            <p className="mt-6 max-w-md text-lg text-muted">
              {texte.start.intro}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/beats" className="btn btn-lime">
                {texte.start.knopfBeats} ({beats.length})
              </Link>
              <Link href="/ids" className="btn btn-ghost">
                {texte.start.knopfWip}
              </Link>
            </div>
          </div>

          {newest ? (
            <div className="halo panel min-w-0 p-3 sm:p-4 lg:rotate-2">
              <YouTubeEmbed videoId={newest.youtubeId} title={newest.title} thumbnail={newest.thumbnail} priority />
              <div className="flex items-end justify-between gap-4 px-1 pt-4">
                <div className="min-w-0">
                  <h2 className="break-words text-4xl">
                    <Link href={`/beats/${newest.slug}`} className="hover:underline">
                      {beatName(newest).name}
                    </Link>
                  </h2>
                  <p className="mt-1 text-sm font-bold">{texte.start.neuesterBeat}</p>
                </div>
                <div aria-hidden="true" className="eq flex h-14 w-24 shrink-0 items-stretch gap-0.5 text-accent-2">
                  {bars.map((h, i) => (
                    <span key={i} style={{ marginTop: `${(100 - h) * 0.56}px`, animationDelay: `${i * -0.23}s` }} />
                  ))}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </section>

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
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="wip-heading" className={heading}>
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
