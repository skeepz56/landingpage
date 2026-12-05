import Link from "next/link";
import type { Beat } from "@/lib/types";
import { YouTubeEmbed } from "@/components/youtube-embed";

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("de-DE", { year: "numeric", month: "short" });
}

export function BeatCard({ beat, index }: { beat: Beat; index?: number }) {
  return (
    <article className="card card-hover group flex h-full flex-col overflow-hidden">
      <div className="relative p-3 pb-0">
        <YouTubeEmbed
          videoId={beat.youtubeId}
          title={beat.title}
          thumbnail={beat.thumbnail}
          youtubeUrl={beat.youtubeUrl}
        />
        {typeof index === "number" ? (
          <span
            aria-hidden="true"
            className="num absolute left-5 top-5 rounded-full bg-bg/70 px-2.5 py-0.5 text-sm text-accent backdrop-blur"
          >
            {String(index + 1).padStart(2, "0")}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="min-w-0 font-display text-lg font-bold leading-tight text-ink">
            <Link href={`/beats/${beat.slug}`} className="transition-colors hover:text-accent">
              {beat.title}
            </Link>
          </h3>
          {beat.free ? (
            <span className="shrink-0 rounded-full border border-accent-2/40 bg-accent-2/10 px-2 py-0.5 font-mono text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-accent-2">
              Free
            </span>
          ) : null}
        </div>

        <p className="meta mt-auto">
          {beat.genre ? <span>{beat.genre}</span> : null}
          {beat.bpm ? <span> · {beat.bpm} BPM</span> : null}
          {beat.musicalKey ? <span> · {beat.musicalKey}</span> : null}
          {formatDate(beat.publishedAt) ? <span> · {formatDate(beat.publishedAt)}</span> : null}
        </p>
      </div>
    </article>
  );
}
