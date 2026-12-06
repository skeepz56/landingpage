"use client";

import { useEffect, useRef } from "react";
import { NextIcon, PlayIcon } from "@/components/icons";
import { VideoVolume } from "@/components/video-volume";
import { usePlayerSnapshot } from "@/components/player-provider";
import { useVideoBridge, YOUTUBE_ORIGIN } from "@/components/use-video-bridge";
import { texte } from "@/content/texte";
import { useVideo } from "@/lib/playback";
import { radio, useRadio, type RadioItem } from "@/lib/radio";

const t = texte.radio;

/** Startet das Radio mit den übergebenen Beats (gemischt). */
export function RadioButton({ items, className = "btn btn-ghost", title = t.knopfTitel }: { items: RadioItem[]; className?: string; title?: string }) {
  return (
    <button type="button" className={className} title={title} disabled={!items.length} onClick={() => radio.start(items)}>
      <PlayIcon /> {t.knopf}
    </button>
  );
}

/** Der Player des Radios: ein Embed, das bei jedem Beat neu lädt (Autoplay bleibt erlaubt, weil der Nutzer es gestartet hat). */
function RadioFrame({ videoId, title, bpm }: { videoId: string; title: string; bpm?: number }) {
  const frame = useRef<HTMLIFrameElement>(null);
  useVideoBridge(frame, videoId, true, bpm);
  return (
    <iframe
      ref={frame}
      key={videoId}
      src={`${YOUTUBE_ORIGIN}/embed/${videoId}?autoplay=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}`}
      title={`${t.player}: ${title}`}
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
      className="absolute inset-0 size-full"
    />
  );
}

/**
 * Leiste „Radio läuft · Nächster · Stopp“ unten. Das Video liegt neben den Knöpfen, nie darunter oder darüber.
 * Startet ein WIP-Track, endet das Radio (es läuft immer nur eine Quelle).
 */
export function RadioBar() {
  const { active, item } = useRadio();
  const video = useVideo();
  const { playing: wipPlaying } = usePlayerSnapshot();

  useEffect(() => {
    if (wipPlaying && radio.get().active) radio.stop();
  }, [wipPlaying]);

  if (!active || !item) return null;
  const running = video?.id === item.id && video.playing !== false;
  return (
    <>
      <div aria-hidden="true" className="h-36 sm:h-32" />
      <section aria-label={t.name} className="radio-bar flex items-center gap-3 p-2.5">
        <div className="relative aspect-video w-32 shrink-0 overflow-hidden rounded-md bg-surface sm:w-44">
          {/* key am Frame: neuer Beat = neues Embed */}
          <RadioFrame key={item.id} videoId={item.id} title={item.title} bpm={item.bpm} />
        </div>
        <div className="min-w-0 flex-1">
          <p role="status" className="text-xs font-bold text-accent-2">
            {running ? t.laeuft : t.pausiert}
          </p>
          <p className="truncate font-display text-lg leading-tight">{item.title}</p>
          <div className="mt-1 flex flex-wrap items-center gap-x-1">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => radio.next()}>
              {t.naechster} <NextIcon />
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => radio.stop()}>
              {t.stopp}
            </button>
          </div>
          <VideoVolume />
        </div>
      </section>
    </>
  );
}
