import type { Beat } from "@/lib/types";
import { YouTubeEmbed } from "@/components/youtube-embed";
import { LiveCard } from "@/components/live-card";
import { NowPlaying } from "@/components/now-playing";
import { BeatNameLink } from "@/components/beat-name-link";
import { BeatFacts } from "@/components/beat-facts";
import { beatName, formatBeatDate } from "@/lib/beat-text";
import { texte } from "@/content/texte";

export function BeatCard({ beat }: { beat: Beat }) {
  const { name, rest } = beatName(beat);
  return (
    <article className="h-full">
      <LiveCard videoId={beat.youtubeId} foil className="flex h-full flex-col">
        <YouTubeEmbed videoId={beat.youtubeId} title={beat.title} thumbnail={beat.thumbnail} bpm={beat.bpm} />
        <h3 className="mt-2 break-words text-xl">
          <BeatNameLink id={beat.youtubeId} slug={beat.slug} name={name} className="flex min-h-11 items-center hover:text-accent-2" />
        </h3>
        <p className="flex items-center gap-3 font-mono text-xs text-muted">
          {formatBeatDate(beat.publishedAt)}
          {beat.free ? <span className="tape-note tape-lime">{texte.beats.free}</span> : null}
        </p>
        <BeatFacts beat={beat} className="mt-0.5" />
        <NowPlaying videoId={beat.youtubeId} />
        {/* Beschreibung nur bei Zeiger oder Fokus; auf Touch steht sie auf der Detailseite. */}
        {rest ? <p className="card-rest mt-2 line-clamp-2 text-sm text-muted">{rest}</p> : null}
      </LiveCard>
    </article>
  );
}
