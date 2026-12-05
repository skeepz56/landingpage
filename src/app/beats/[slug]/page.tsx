import Link from "next/link";
import { notFound } from "next/navigation";
import { beats } from "@/data/beats";
import { YouTubeEmbed } from "@/components/youtube-embed";
import { siteConfig } from "@/config/site";

export function generateStaticParams() {
  return beats.map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const beat = beats.find((b) => b.slug === slug);
  if (!beat) return {};
  const url = `${siteConfig.url}/beats/${beat.slug}`;
  const description = `${beat.title} – Beat von skeepz.`;
  return {
    title: beat.title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      locale: "de_DE",
      siteName: siteConfig.name,
      title: beat.title,
      description,
      url,
    },
    twitter: { card: "summary", title: beat.title, description },
  };
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("de-DE", { year: "numeric", month: "long", day: "numeric" });
}

export default async function BeatDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const beat = beats.find((b) => b.slug === slug);
  if (!beat) notFound();

  const date = formatDate(beat.publishedAt);

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <Link href="/beats" className="meta transition-colors hover:text-accent">
        ← Alle Beats
      </Link>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <span className="pill">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-accent-2" />
          Beat
        </span>
        {beat.free ? <span className="pill text-accent-2">Free im Titel</span> : null}
        {date ? <span className="pill">{date}</span> : null}
      </div>

      <h1 className="chroma mt-4 font-display text-[clamp(2.2rem,6vw,4.5rem)] font-extrabold italic leading-[0.86]">
        {beat.title}
      </h1>

      <div className="card mt-8 p-3">
        <YouTubeEmbed
          videoId={beat.youtubeId}
          title={beat.title}
          thumbnail={beat.thumbnail}
          youtubeUrl={beat.youtubeUrl}
        />
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <a
          href={beat.youtubeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-ghost"
        >
          Auf YouTube öffnen ↗
        </a>
        <Link href="/kontakt" className="btn btn-primary">
          Lizenz anfragen
        </Link>
      </div>

      <p className="meta mt-8 border-t border-line pt-4">
        Quelle: YouTube @Skeepz. Finale Lizenz-/Rechtehinweise werden geklärt; „FREE“ im Titel ist
        keine vollständige Rechtezusage.
      </p>
    </main>
  );
}
