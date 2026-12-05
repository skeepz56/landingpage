import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { listWip, toPublicTrack } from "@/lib/ids-storage";
import { getBeats } from "@/lib/youtube";
import { splitTitle } from "@/lib/beat-text";
import { BeatCard } from "@/components/beat-card";
import { WipPlayer } from "@/components/wip-player";
import { YouTubeEmbed } from "@/components/youtube-embed";
import { ArrowIcon } from "@/components/icons";

const shell = "mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8";
const heading = "text-[clamp(2.8rem,8vw,5.5rem)] italic leading-[0.85]";
const bars = [40, 72, 55, 90, 64, 100, 48, 82, 60, 95, 38, 70];

export default async function Home() {
  const beats = await getBeats();
  const [newest, ...older] = beats;

  return (
    <main>
      <section className="contours overflow-hidden text-accent">
        <div className={`${shell} grid items-center gap-10 py-12 lg:grid-cols-[1.05fr_0.95fr] lg:py-20`}>
          <div className="min-w-0">
            <h1 className="text-[clamp(3.6rem,15vw,6rem)] uppercase leading-[0.82] text-ink">
              Beats,
              <br />
              <span className="text-accent-2">die drücken.</span>
            </h1>
            <p className="mt-6 max-w-md text-lg text-muted">
              Alle Beats von meinem YouTube-Kanal, plus unfertige Tracks zum Reinhören.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/beats" className="btn btn-lime">
                Alle {beats.length} Beats
              </Link>
              <Link href="/ids" className="btn btn-ghost">
                Work in Progress
              </Link>
            </div>
          </div>

          {newest ? (
            <div className="block-peri min-w-0 rounded-3xl p-3 sm:p-4 lg:rotate-2">
              <YouTubeEmbed videoId={newest.youtubeId} title={newest.title} thumbnail={newest.thumbnail} priority />
              <div className="flex items-end justify-between gap-4 px-1 pt-4">
                <div className="min-w-0">
                  <h2 className="break-words text-5xl italic">
                    <Link href={`/beats/${newest.slug}`} className="hover:underline">
                      {splitTitle(newest.title).name}
                    </Link>
                  </h2>
                  <p className="mt-1 text-sm font-bold">Neuester Beat</p>
                </div>
                <div aria-hidden="true" className="eq flex h-14 w-24 shrink-0 items-stretch gap-0.5">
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
            Frisch vom Kanal
          </h2>
          <Link href="/beats" className="btn btn-ghost">
            Alle Beats <ArrowIcon />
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
      <section aria-labelledby="wip-heading" data-nosnippet="" className="block-lime contours overflow-hidden">
        <div className={`${shell} py-16`}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="wip-heading" className={heading}>
                Rohe Skizzen
              </h2>
              <p className="mt-3 max-w-md font-medium">Demos und Halbfertiges. Hören, teilen, Feedback schicken.</p>
            </div>
            <Link href="/ids" className="btn btn-dark">
              Alle WIPs <ArrowIcon />
            </Link>
          </div>
          <div className="mt-8 text-ink">
            <Suspense fallback={<div className="player h-80 rounded-3xl" />}>
              <LatestWip />
            </Suspense>
          </div>
        </div>
      </section>

      <section aria-labelledby="kontakt-heading" className={`${shell} py-16`}>
        <div className="block-coral contours overflow-hidden rounded-3xl p-8 sm:p-12">
          <h2 id="kontakt-heading" className={heading}>
            Beat gesucht?
          </h2>
          <p className="mt-4 max-w-md text-lg font-medium">Schreib kurz, wofür. Lizenz-Details klären wir direkt.</p>
          <Link href="/kontakt" className="btn btn-dark mt-7">
            Kontakt aufnehmen
          </Link>
        </div>
      </section>
    </main>
  );
}

async function LatestWip() {
  await connection();
  const tracks = await listWip().catch((error) => {
    console.error("WIP-Liste nicht ladbar", error);
    return null;
  });
  if (!tracks?.length) {
    return (
      <p className="player rounded-3xl p-6 text-muted">
        {tracks ? "Gerade liegt nichts in der Werkstatt." : "Die WIP-Tracks sind gerade nicht erreichbar."}
      </p>
    );
  }
  return <WipPlayer tracks={[toPublicTrack(tracks[0])]} />;
}
