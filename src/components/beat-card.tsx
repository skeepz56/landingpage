import Link from "next/link";
import type { Beat } from "@/lib/types";
import { YouTubeEmbed } from "@/components/youtube-embed";
import { formatBeatDate, splitTitle } from "@/lib/beat-text";

export function BeatCard({ beat }: { beat: Beat }) {
  const { name, rest } = splitTitle(beat.title);
  return (
    <article className="flex h-full flex-col">
      <YouTubeEmbed videoId={beat.youtubeId} title={beat.title} thumbnail={beat.thumbnail} />
      <h3 className="mt-3 break-words text-3xl italic">
        <Link href={`/beats/${beat.slug}`} className="hover:text-accent-2">
          {name}
        </Link>
      </h3>
      {rest ? <p className="mt-1 line-clamp-2 text-sm text-muted">{rest}</p> : null}
      <p className="mt-auto flex items-center gap-3 pt-2 font-mono text-xs text-muted">
        {formatBeatDate(beat.publishedAt)}
        {beat.free ? <span className="rounded-full bg-accent-2 px-2 py-0.5 font-bold text-bg">FREE</span> : null}
      </p>
    </article>
  );
}
