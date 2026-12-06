"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { usePlayer } from "@/components/player-provider";
import { formatTime } from "@/components/waveform";
import { BackIcon, CloseIcon, ForwardIcon, NextIcon, PauseIcon, PlayIcon, PrevIcon } from "@/components/icons";
import { texte } from "@/content/texte";
import { trackId } from "@/lib/wip-format";
import { useVideo } from "@/lib/playback";

const SKIP = 10;

/** Schwebt unten, sobald ein Track läuft und die Steuerung seines großen Players nicht im Bild ist. */
export function MiniPlayer() {
  const { track, queue, index, started, isShown, playing, failed, current, duration, toggle, seek, step, close } = usePlayer();
  const video = useVideo();
  // Nie eine Leiste über ein laufendes Video legen.
  if (!started || isShown || !track || video?.playing) return null;

  const isList = queue.length > 1;
  return (
    <>
      {/* Platzhalter, damit die Bubble das Seitenende nicht verdeckt. */}
      <div aria-hidden="true" className="h-40 sm:h-28" />
      <section aria-label={texte.miniPlayer.name} className="mini-player flex flex-col gap-1 px-3 py-2 sm:flex-row sm:items-center sm:gap-3">
        <div className="order-1 min-w-0 flex-1 px-1 sm:order-2">
          <div className="flex items-baseline justify-between gap-3">
            <Link href={`/stash/wip/${track.slug}`} title={texte.miniPlayer.zumTrack} className="min-w-0 truncate text-sm hover:underline">
              <span className="font-mono font-bold text-accent-2">{texte.stash.id} {trackId(track.slug)}</span>
              <span className="text-muted"> · {track.title}</span>
            </Link>
            <span className="shrink-0 font-mono text-xs tabular-nums text-muted">
              {formatTime(current)} / {formatTime(duration)}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={duration || 1}
            step={0.1}
            value={Math.min(current, duration || 1)}
            onChange={(e) => seek(Number(e.target.value))}
            aria-label={`${texte.stash.id} ${trackId(track.slug)}: Position`}
            aria-valuetext={`${formatTime(current)} von ${formatTime(duration)}`}
            className="volume-range block"
            style={{ "--fill": `${duration ? (current / duration) * 100 : 0}%` } as CSSProperties}
          />
          {failed ? <p role="status" className="text-xs text-danger">{texte.miniPlayer.fehler}</p> : null}
        </div>

        <div className="order-2 flex items-center justify-center gap-1 sm:order-1">
          {isList ? (
            <button type="button" className="ctl" aria-label="Vorheriger Track" disabled={index === 0} onClick={() => step(-1, playing)}>
              <PrevIcon className="size-4" />
            </button>
          ) : null}
          <button type="button" className="ctl" aria-label={`${SKIP} Sekunden zurück`} onClick={() => seek(current - SKIP)}>
            <BackIcon className="size-5" />
          </button>
          <button type="button" className="ctl-main" aria-label={playing ? "Pause" : "Abspielen"} onClick={toggle}>
            {playing ? <PauseIcon className="size-5" /> : <PlayIcon className="ml-0.5 size-5" />}
          </button>
          <button type="button" className="ctl" aria-label={`${SKIP} Sekunden vor`} onClick={() => seek(current + SKIP)}>
            <ForwardIcon className="size-5" />
          </button>
          {isList ? (
            <button type="button" className="ctl" aria-label="Nächster Track" disabled={index === queue.length - 1} onClick={() => step(1, playing)}>
              <NextIcon className="size-4" />
            </button>
          ) : null}
          <button type="button" className="ctl sm:hidden!" aria-label={texte.miniPlayer.schliessen} onClick={close}>
            <CloseIcon />
          </button>
        </div>

        <button type="button" className="ctl order-3 hidden! shrink-0 sm:grid!" aria-label={texte.miniPlayer.schliessen} onClick={close}>
          <CloseIcon />
        </button>
      </section>
    </>
  );
}
