import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BeatNameLink } from "@/components/beat-name-link";
import { ArrowIcon } from "@/components/icons";
import { siteConfig } from "@/config/site";
import { texte } from "@/content/texte";
import { beatName, formatBeatDate } from "@/lib/beat-text";
import { clock, monthName, wrappedYears, yearStats } from "@/lib/catalog-stats";
import { getBeats } from "@/lib/youtube";

type Props = { params: Promise<{ jahr: string }> };
const t = texte.wrapped;

export async function generateStaticParams() {
  const years = wrappedYears(await getBeats());
  // Mit Cache Components braucht die Route mindestens einen Parameter; der Platzhalter liefert 404.
  return years.length ? years.map((y) => ({ jahr: String(y) })) : [{ jahr: "0" }];
}

const parseYear = (value: string) => (/^\d{4}$/.test(value) ? Number(value) : undefined);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const year = parseYear((await params).jahr);
  const stats = year ? yearStats(await getBeats(), year) : undefined;
  if (!year || !stats) notFound();
  const title = `${t.titel} ${year}`;
  const description = `${stats.count} ${stats.count === 1 ? t.beat : t.beats}: ${t.meta}`;
  const url = `${siteConfig.url}/wrapped/${year}`;
  return { title, description, alternates: { canonical: url }, openGraph: { title: `${title} · skeepz`, description, url } };
}

const slide = "wrapped-slide";
const big = "font-display text-[clamp(3rem,16vw,9rem)] leading-none break-words";

async function Detail({ params }: Props) {
  const year = parseYear((await params).jahr);
  const beats = await getBeats();
  const stats = year ? yearStats(beats, year) : undefined;
  if (!year || !stats) notFound();
  const others = wrappedYears(beats).filter((y) => y !== year);
  const { name: newestName } = beatName(stats.newest);

  return (
    <div className="wrapped-slides">
      <section aria-labelledby="w-year" className={slide}>
        <h1 id="w-year" className="thermal text-[clamp(4.5rem,24vw,16rem)] leading-none">
          {year}
        </h1>
        <p className="mt-4 text-xl text-muted">{t.titel}</p>
        <p className="mt-10 text-sm text-muted">{t.weiter}</p>
      </section>

      <section aria-label={t.anzahl} className={slide}>
        <p className={`${big} text-accent-2`}>{stats.count}</p>
        <p className="mt-3 text-2xl">{t.anzahl}</p>
      </section>

      {stats.topMonth ? (
        <section aria-label={t.monat} className={slide}>
          <p className="text-xl text-muted">{t.monat}</p>
          <p className={`${big} mt-3 text-accent-4`}>{monthName(stats.topMonth.month)}</p>
          <p className="mt-3 font-mono text-muted">
            {stats.topMonth.count} {stats.topMonth.count === 1 ? t.beat : t.beats}
          </p>
        </section>
      ) : null}

      {stats.longest?.seconds ? (
        <section aria-label={t.laengster} className={slide}>
          <p className="text-xl text-muted">{t.laengster}</p>
          <p className={`${big} mt-3 text-accent-3`}>{clock(stats.longest.seconds)}</p>
          <p className="mt-3 text-2xl">
            <BeatNameLink id={stats.longest.youtubeId} slug={stats.longest.slug} name={beatName(stats.longest).name} className="inline-flex min-h-11 items-center underline" />
          </p>
        </section>
      ) : null}

      {stats.favouriteMood ? (
        <section aria-label={t.stimmung} className={slide}>
          <p className="text-xl text-muted">{t.stimmung}</p>
          <p className={`${big} mt-3 text-accent`}>{stats.favouriteMood.mood}</p>
          <p className="mt-3 font-mono text-muted">
            {stats.favouriteMood.count} {t.mal}
          </p>
        </section>
      ) : null}

      <section aria-label={t.neuester} className={slide}>
        <p className="text-xl text-muted">{t.neuester}</p>
        <p className="mt-3 text-[clamp(2.2rem,10vw,5.5rem)] leading-tight font-display break-words text-accent-2">
          <BeatNameLink id={stats.newest.youtubeId} slug={stats.newest.slug} name={newestName} className="inline-flex min-h-11 items-center hover:underline" />
        </p>
        <p className="mt-3 font-mono text-muted">{formatBeatDate(stats.newest.publishedAt)}</p>
      </section>

      <section aria-label={t.ende} className={slide}>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/beats" className="btn btn-lime">
            {t.alleBeats} <ArrowIcon />
          </Link>
          <Link href="/story" className="btn btn-ghost">
            {t.story} <ArrowIcon />
          </Link>
        </div>
        {others.length ? (
          <nav aria-label={t.andereJahre} className="mt-8 flex flex-wrap justify-center gap-x-5">
            {others.map((y) => (
              <Link key={y} href={`/wrapped/${y}`} className="inline-flex min-h-11 items-center font-mono text-accent-3 underline">
                {y}
              </Link>
            ))}
          </nav>
        ) : null}
      </section>
    </div>
  );
}

export default function WrappedPage({ params }: Props) {
  return (
    <main>
      <Suspense fallback={<div className="skeleton m-4 h-[80dvh]" />}>
        <Detail params={params} />
      </Suspense>
    </main>
  );
}
