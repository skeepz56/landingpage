import Link from "next/link";
import { notFound } from "next/navigation";
import { unfinishedTracks } from "@/data/ids";
import { AudioPlayer } from "@/components/audio-player";
import { ShareButton } from "@/components/share-button";
import { siteConfig } from "@/config/site";

export const metadata = {
  title: "Work in Progress",
  robots: { index: false, follow: false },
};

export function generateStaticParams() {
  const params = unfinishedTracks.map((t) => ({ slug: t.slug }));
  // Cache Components verlangt ≥1 Eintrag; Platzhalter wird per notFound() abgefangen
  return params.length > 0 ? params : [{ slug: "__placeholder__" }];
}

function formatDuration(s?: number): string | null {
  if (!s || Number.isNaN(s)) return null;
  const total = Math.round(s);
  if (total <= 0 || Number.isNaN(total)) return null;
  const m = Math.floor(total / 60);
  const sec = (total % 60).toString().padStart(2, "0");
  return `${m}:${sec}`;
}

export default async function IdDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const track = unfinishedTracks.find((t) => t.slug === slug);
  if (!track) notFound();

  const shareUrl = `${siteConfig.url}/ids/${track.slug}`;
  const duration = formatDuration(track.durationSeconds);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
      <Link href="/ids" className="meta transition-colors hover:text-accent">← Work in Progress</Link>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <span className="pill">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-accent-2 pulse-dot" />
          WIP · öffentlich
        </span>
        <span className="pill">{track.format.toUpperCase()}</span>
        {track.version ? <span className="pill">{track.version}</span> : null}
      </div>

      <h1 className="chroma mt-4 font-display text-[clamp(2.4rem,7vw,5rem)] font-extrabold italic leading-[0.84]">
        {track.title}
      </h1>

      <div className="meta mt-4 flex flex-wrap gap-x-4 gap-y-1">
        {duration ? <span>{duration}</span> : null}
        {track.bpm ? <span>{track.bpm} BPM</span> : null}
        {track.musicalKey ? <span>{track.musicalKey}</span> : null}
      </div>

      <div className="card iris-ring mt-6 p-5">
        <AudioPlayer track={track} />
        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line pt-5">
          <ShareButton url={shareUrl} title={track.title} />
          <span className="meta break-all">{shareUrl}</span>
        </div>
      </div>

      {track.notes ? (
        <section aria-labelledby="notes-heading" className="mt-8">
          <h2 id="notes-heading" className="text-lg font-bold">Notizen</h2>
          <p className="mt-2 whitespace-pre-line text-muted">{track.notes}</p>
        </section>
      ) : null}

      <p className="meta mt-8 border-t border-line pt-4">
        Unfertig – kann sich noch ändern. Öffentlich hörbar/teilbar, aber nicht indexiert; keine
        Lizenz zur Veröffentlichung. Rechte bleiben bei skeepz.
      </p>
    </main>
  );
}
