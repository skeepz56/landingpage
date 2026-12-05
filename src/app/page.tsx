import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { listWip, type WipMeta } from "@/lib/ids-storage";
import { WaveformPlayer } from "@/components/waveform-player";
import { ShareButton } from "@/components/share-button";
import { beats } from "@/data/beats";
import { BeatCard } from "@/components/beat-card";
import { siteConfig } from "@/config/site";

const featured = beats.slice(0, 3);
const marqueeItems = ["FREE BEATS", "WORK IN PROGRESS", "2026", "SKEepz", "BEATS, DIE DRÜCKEN"];

export default function Home() {
  return (
    <main>
      {/* ---------------------------------------------------------------- HERO */}
      <section className="relative isolate overflow-hidden border-b border-line">
        <div aria-hidden="true" className="absolute inset-0 -z-10">
          <div className="aurora" />
          <div className="rings absolute inset-0 opacity-70" />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-bg/10 to-bg" />
        </div>

        <div className="mx-auto grid w-full max-w-6xl items-center gap-14 px-4 pb-16 pt-14 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:px-8 lg:pb-24 lg:pt-20">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="pill">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-accent-2 pulse-dot" />
                2026
              </span>
              <span className="pill">Beats</span>
              <span className="pill">WIP</span>
            </div>

            <h1 className="chroma mt-6 font-display text-[clamp(3.2rem,11vw,8.5rem)] font-extrabold italic leading-[0.78] tracking-[-0.04em]">
              BEATS,
              <br />
              <span className="text-accent">DIE DRÜCKEN.</span>
            </h1>

            <p className="mt-7 max-w-lg text-lg text-muted">
              Fertige Beats hörst du direkt. Unfertige Tracks landen hier als{" "}
              <strong className="text-ink">Work in Progress</strong> — öffentlich hörbar, nicht
              indexiert.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/beats" className="btn btn-primary">
                Beats hören
              </Link>
              <Link href="/ids" className="btn btn-ghost">
                Zum WIP-Bereich
              </Link>
            </div>

            <p className="meta mt-6">
              Quelle:{" "}
              <a
                href={siteConfig.youtubeChannelUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent hover:underline"
              >
                YouTube @Skeepz
              </a>
            </p>
          </div>

          <HeroCard />
        </div>
      </section>

      {/* ------------------------------------------------------------- MARQUEE */}
      <div aria-hidden="true" className="marquee border-b border-line bg-surface/40 py-3">
        <div className="marquee-track">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex shrink-0 items-center">
              {marqueeItems.map((item) => (
                <span key={`${copy}-${item}`} className="flex items-center">
                  <span className="meta px-5 whitespace-nowrap">{item}</span>
                  <span className="size-1.5 rounded-full bg-accent" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* -------------------------------------------------------------- FEATURED */}
      <section
        aria-labelledby="featured-heading"
        className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:px-8"
      >
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="pill">Katalog</span>
            <h2
              id="featured-heading"
              className="chroma mt-3 font-display text-[clamp(2.4rem,6vw,4.5rem)] font-extrabold italic leading-[0.84]"
            >
              Neueste Beats
            </h2>
          </div>
          <Link href="/beats" className="btn btn-ghost">
            Alle Beats →
          </Link>
        </div>

        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((beat, i) => (
            <li key={beat.id}>
              <BeatCard beat={beat} index={i} />
            </li>
          ))}
        </ul>
      </section>

      {/* -------------------------------------------------------- WORK IN PROGRESS */}
      <section
        aria-labelledby="wip-heading"
        className="relative isolate overflow-hidden border-y border-line bg-surface/30"
      >
        <div aria-hidden="true" className="absolute inset-0 -z-10">
          <div className="rings absolute inset-0 opacity-50" />
          <div className="absolute -right-24 top-1/4 size-96 rounded-full bg-accent/10 blur-3xl" />
        </div>

        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:px-8">
          <div className="self-center">
            <span className="pill">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-accent-2 pulse-dot" />
              Work in Progress
            </span>
            <h2
              id="wip-heading"
              className="chroma mt-4 font-display text-[clamp(2.4rem,6vw,4.5rem)] font-extrabold italic leading-[0.82]"
            >
              ROHE
              <br />
              <span className="text-accent-2">SKIZZEN.</span>
            </h2>
            <p className="mt-5 max-w-md text-muted">
              Demos, Halbfertiges, Ideen mit Ecken. <strong className="text-ink">Öffentlich hörbar und
              teilbar</strong> — aber <strong className="text-ink">nicht indexiert</strong>. Jeder Track
              bekommt Waveform, Dauer und Share-Link.
            </p>
            <ul className="mt-6 flex flex-wrap gap-2">
              <li className="pill">MP3 / WAV / FLAC</li>
              <li className="pill">öffentlich hörbar</li>
              <li className="pill">noindex</li>
            </ul>
          </div>

          <Suspense fallback={<WipSkeleton />}>
            <LatestWipHome />
          </Suspense>
        </div>
      </section>

      {/* --------------------------------------------------------------- KONTAKT */}
      <section
        aria-labelledby="kontakt-heading"
        className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:px-8"
      >
        <div className="card relative overflow-hidden p-8 sm:p-12">
          <div aria-hidden="true" className="aurora opacity-25" />
          <div aria-hidden="true" className="absolute inset-0 bg-bg/35" />
          <div className="relative max-w-2xl">
            <span className="pill">Kontakt</span>
            <h2
              id="kontakt-heading"
              className="chroma mt-4 font-display text-[clamp(2.2rem,6vw,4.2rem)] font-extrabold italic leading-[0.84]"
            >
              BEAT BUCHEN
              <br />
              ODER BAUEN?
            </h2>
            <p className="mt-4 max-w-xl text-muted">
              Schreib kurz, wofür du den Beat brauchst. Lizenz-Details klären wir direkt.
            </p>
            <Link href="/kontakt" className="btn btn-primary mt-7">
              Kontakt aufnehmen
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

function HeroCard() {
  return (
    <div className="relative mx-auto w-full min-w-0 max-w-[min(26rem,100%)]">
      <div
        aria-hidden="true"
        className="absolute -inset-8 rounded-full opacity-30 blur-3xl"
        style={{ background: "var(--iris)" }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 rotate-6 rounded-[1.6rem] border border-line bg-surface/70"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -rotate-6 rounded-[1.6rem] border border-line bg-surface/40"
      />
      <div className="card iris-ring float-card relative overflow-hidden">
        <div className="relative flex h-44 items-center justify-center overflow-hidden">
          <div aria-hidden="true" className="absolute inset-0" style={{ background: "var(--iris)" }} />
          <div aria-hidden="true" className="rings absolute inset-0 opacity-50 mix-blend-overlay" />
          <span
            className="relative font-display text-5xl font-extrabold italic text-black"
            style={{ textShadow: "2px 0 0 rgba(255,90,77,0.9), -2px 0 0 rgba(62,224,232,0.9)" }}
          >
            skeepz
          </span>
          <span className="absolute left-3 top-3 rounded-full bg-black/40 px-2.5 py-1 font-mono text-[0.6rem] uppercase tracking-[0.16em] text-white/90 backdrop-blur">
            2026
          </span>
        </div>

        <div className="p-5">
          <p className="meta">Dein Jahr in Beats</p>
          <div className="mt-1 flex items-end gap-2">
            <span className="num text-6xl text-accent">{beats.length}</span>
            <span className="pb-1.5 text-sm leading-tight text-muted">
              fertige Beats
              <br />
              auf YouTube
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-line bg-bg/40 p-3">
              <span className="meta block">WIP</span>
              <span className="num text-2xl text-accent-2">live</span>
            </div>
            <div className="rounded-xl border border-line bg-bg/40 p-3">
              <span className="meta block">Status</span>
              <span className="num text-2xl text-accent-3">2026</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function WipSkeleton() {
  return <div className="card min-h-72 animate-pulse" aria-hidden="true" />;
}

async function LatestWipHome() {
  await connection();
  const tracks: WipMeta[] = await listWip();
  const latest = tracks[0];

  return (
    <div className="card iris-ring relative overflow-hidden p-5 sm:p-6">
      <div
        aria-hidden="true"
        className="absolute -right-16 -top-16 size-56 rounded-full bg-accent/20 blur-3xl"
      />
      <div className="relative">
        <div className="flex items-center justify-between gap-3">
          <span className="pill">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-accent-2 pulse-dot" />
            Neuestes WIP
          </span>
          {latest ? <span className="meta">{latest.format}</span> : null}
        </div>

        {!latest ? (
          <div className="mt-5">
            <p className="num text-3xl sm:text-4xl">Noch nichts hochgeladen.</p>
            <p className="mt-2 max-w-sm text-sm text-muted">
              Sobald der erste Track drin ist, erscheint er hier — mit Waveform, Dauer und
              Share-Link.
            </p>
            <Link href="/ids" className="btn btn-ghost mt-6">
              Zu /ids →
            </Link>
          </div>
        ) : (
          <>
            <h3 className="num mt-4 break-words text-3xl leading-[0.92] sm:text-4xl">{latest.title}</h3>

            <div className="mt-5 rounded-xl border border-line bg-bg/50 p-4">
              <WaveformPlayer src={`/ids/wip/${latest.slug}/audio`} title={latest.title} />
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link href="/ids" className="btn btn-primary">
                Zur Unterseite /ids →
              </Link>
              <ShareButton
                url={`${siteConfig.url}/ids/wip/${latest.slug}`}
                title={latest.title}
              />
            </div>

            <p className="meta mt-3">
              {tracks.length} WIP{tracks.length === 1 ? "" : "s"} · öffentlich hörbar · nicht indexiert
            </p>
          </>
        )}
      </div>
    </div>
  );
}
