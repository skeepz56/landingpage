import type { Metadata } from "next";
import Link from "next/link";
import { ArrowIcon, ExternalIcon } from "@/components/icons";
import { LiveCard } from "@/components/live-card";
import { PageHeading } from "@/components/page-heading";
import { siteConfig } from "@/config/site";
import { about, hasAboutContent } from "@/content/about";
import { texte } from "@/content/texte";

const t = texte.about;

export const metadata: Metadata = {
  title: t.titel,
  description: t.meta,
  alternates: { canonical: `${siteConfig.url}/about` },
  openGraph: { title: `${t.titel} · skeepz`, description: t.meta, url: `${siteConfig.url}/about`, images: ["/opengraph-image"] },
  // Solange nichts gepflegt ist, gibt es nichts zu indexieren.
  robots: hasAboutContent() ? { index: true, follow: true } : { index: false, follow: true },
};

/** Abschnitte ohne Inhalt erscheinen nicht; ganz ohne Inhalt steht ein kurzer Text da. */
export default function AboutPage() {
  const paragraphs = about.portraet.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <PageHeading title={t.titel}>{hasAboutContent() ? null : <p>{t.leer}</p>}</PageHeading>
      {hasAboutContent() ? null : (
        <div className="flex flex-wrap gap-3">
          <Link href="/beats" className="btn btn-lime">
            {t.zuBeats} <ArrowIcon />
          </Link>
          <a href={siteConfig.youtubeChannelUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
            {t.zuYoutube} <ExternalIcon />
          </a>
        </div>
      )}

      {paragraphs.length ? (
        <section aria-labelledby="about-portraet" className="mb-12">
          <h2 id="about-portraet" className="text-2xl">{t.portraet}</h2>
          <div className="mt-4 max-w-prose space-y-4 text-lg">
            {paragraphs.map((p) => (
              <p key={p} className="whitespace-pre-line">{p}</p>
            ))}
          </div>
        </section>
      ) : null}

      {about.gear.length ? (
        <section aria-labelledby="about-gear" className="mb-12">
          <h2 id="about-gear" className="text-2xl">{t.gear}</h2>
          <ul className="mt-4 grid gap-5 sm:grid-cols-2">
            {about.gear.map((g) => (
              <li key={g.name} className="min-w-0">
                <LiveCard videoId="" foil className="h-full">
                  <h3 className="break-words text-xl">{g.name}</h3>
                  {g.text ? <p className="mt-1 text-muted">{g.text}</p> : null}
                </LiveCard>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {about.entstehung.length ? (
        <section aria-labelledby="about-steps" className="mb-12">
          <h2 id="about-steps" className="text-2xl">{t.entstehung}</h2>
          <ol className="mt-4 space-y-4">
            {about.entstehung.map((s, i) => (
              <li key={s.titel} className="panel flex gap-4 p-4">
                <span aria-hidden="true" className="font-display text-3xl text-accent-2">{i + 1}</span>
                <div className="min-w-0">
                  <h3 className="break-words text-lg">{s.titel}</h3>
                  <p className="text-muted">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </main>
  );
}
