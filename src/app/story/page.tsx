import type { Metadata } from "next";
import Link from "next/link";
import { PageHeading } from "@/components/page-heading";
import { ArrowIcon } from "@/components/icons";
import { siteConfig } from "@/config/site";
import { timeline } from "@/content/timeline";
import { texte } from "@/content/texte";
import { beatName, formatBeatDate } from "@/lib/beat-text";
import { buildTimeline } from "@/lib/timeline";
import { getBeats } from "@/lib/youtube";

const t = texte.story;

export const metadata: Metadata = {
  title: t.titel,
  description: t.meta,
  alternates: { canonical: `${siteConfig.url}/story` },
  openGraph: { title: `${t.titel} · skeepz`, description: t.meta, url: `${siteConfig.url}/story`, images: ["/opengraph-image"] },
};

export default async function StoryPage() {
  const years = buildTimeline(await getBeats(), timeline);
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <PageHeading title={t.titel}>
        <p>{t.intro}</p>
      </PageHeading>
      {years.length === 0 ? <p className="text-muted">{t.leer}</p> : null}
      <ol className="space-y-14 sm:space-y-20">
        {years.map((y) => (
          <li key={y.year}>
            <section aria-labelledby={`jahr-${y.year}`}>
              <h2 id={`jahr-${y.year}`} className="thermal text-[clamp(4rem,20vw,9rem)] leading-none">
                {y.year}
              </h2>
              {y.count ? (
                <p className="mt-3 font-mono text-sm text-muted">
                  {y.count} {y.count === 1 ? t.beat : t.beats}
                </p>
              ) : null}
              <ul className="mt-5 space-y-4 border-l-2 border-line-strong pl-4">
                {y.first ? (
                  <li>
                    <p className="text-sm text-muted">{y.items.some((i) => i.kind === "first") ? t.ersteVeroeffentlichung : t.ersterBeat}</p>
                    <Link href={`/beats/${y.first.slug}`} className="inline-flex min-h-11 items-center gap-1 font-display text-xl text-accent-2 hover:underline">
                      {beatName(y.first).name} <ArrowIcon />
                    </Link>
                    <p className="font-mono text-xs text-muted">{formatBeatDate(y.first.publishedAt)}</p>
                  </li>
                ) : null}
                {y.items.map((item) =>
                  item.kind === "first" ? null : item.kind === "milestone" ? (
                    <li key={`m${item.n}`}>
                      <p className="font-display text-lg text-accent-4">
                        {item.n}
                        {t.meilenstein}
                      </p>
                      <Link href={`/beats/${item.beat.slug}`} className="inline-flex min-h-11 items-center gap-1 hover:underline">
                        {beatName(item.beat).name} <ArrowIcon />
                      </Link>
                      <p className="font-mono text-xs text-muted">{formatBeatDate(item.beat.publishedAt)}</p>
                    </li>
                  ) : (
                    <li key={`h${item.date}${item.title}`}>
                      <p className="font-display text-lg text-accent-3">{item.title}</p>
                      {item.text ? <p className="max-w-prose text-muted">{item.text}</p> : null}
                      <p className="font-mono text-xs text-muted">{formatBeatDate(item.date)}</p>
                    </li>
                  ),
                )}
              </ul>
            </section>
          </li>
        ))}
      </ol>
    </main>
  );
}
