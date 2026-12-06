"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type TouchEvent } from "react";
import { trackPath, usePlayer, usePlayerTime } from "@/components/player-provider";
import { formatTime } from "@/components/waveform";
import { BackIcon, ChevronDownIcon, CloseIcon, ForwardIcon, NextIcon, PauseIcon, PlayIcon, PrevIcon } from "@/components/icons";
import { texte } from "@/content/texte";
import { useVideo } from "@/lib/playback";

const SKIP = 10;
/** Unter 640 px (Tailwind `sm`): einzeilig im Ruhezustand. */
const MOBILE = "(max-width: 39.999rem)";
/** Wischen nach unten: Mindestweg in px; das Verhältnis zur Seitwärtsbewegung hält Regler-Ziehen draußen. */
const SWIPE = 48;

function subscribe(listener: () => void) {
  const query = window.matchMedia(MOBILE);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}
const useMobile = () =>
  useSyncExternalStore(subscribe, () => window.matchMedia(MOBILE).matches, () => false);

/** Wärme-Fortschrittsstreifen am unteren Rand der einzeiligen Leiste; nur diese kleine Komponente rendert pro Frame. */
function Strip({ duration }: { duration: number }) {
  const time = usePlayerTime();
  const share = duration > 0 ? Math.min(1, time / duration) : 0;
  return (
    <span aria-hidden="true" className="mini-strip">
      <span className="row-progress" style={{ clipPath: `inset(0 ${(1 - share) * 100}% 0 0)` }} />
    </span>
  );
}

/** Schwebt unten, sobald ein Track läuft und die Steuerung seines großen Players nicht im Bild ist. */
export function MiniPlayer() {
  const { track, queue, index, started, isShown, playing, failed, duration, toggle, seek, step, close } = usePlayer();
  const current = usePlayerTime();
  const video = useVideo();
  const mobile = useMobile();
  /** Auf Mobil: aufgeklappt (sonst einzeilig). Auf größeren Bildschirmen immer voll. */
  const [open, setOpen] = useState(false);
  const compact = mobile && !open;
  const swipe = useRef<{ x: number; y: number } | null>(null);
  /** Der umschaltende Knopf wechselt beim Auf-/Zuklappen; der Fokus soll mitwandern. */
  const toggleRef = useRef<HTMLButtonElement>(null);
  const refocus = useRef(false);

  useEffect(() => {
    if (refocus.current) {
      refocus.current = false;
      toggleRef.current?.focus();
    }
  }, [open]);

  // Nie eine Leiste über ein laufendes Video legen.
  if (!started || isShown || !track || video?.playing) return null;

  const isList = queue.length > 1;
  const change = (next: boolean) => {
    refocus.current = true;
    setOpen(next);
  };
  const onTouchStart = (e: TouchEvent) => {
    const t = e.touches[0];
    swipe.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e: TouchEvent) => {
    const start = swipe.current;
    swipe.current = null;
    if (!start || !mobile || !open) return;
    const t = e.changedTouches[0];
    const dy = t.clientY - start.y;
    if (dy > SWIPE && dy > Math.abs(t.clientX - start.x) * 1.5) change(false);
  };

  return (
    <>
      {/* Platzhalter, damit die Bubble das Seitenende nicht verdeckt. */}
      <div aria-hidden="true" className={compact ? "h-24" : "h-44 sm:h-32"} />
      <section
        aria-label={texte.miniPlayer.name}
        className={`mini-player ${compact ? "mini-compact flex items-center gap-1 py-1 pl-4 pr-2" : "flex flex-col gap-1 px-3 py-2 sm:flex-row sm:items-center sm:gap-3"}`}
        onTouchStart={mobile ? onTouchStart : undefined}
        onTouchEnd={mobile ? onTouchEnd : undefined}
      >
        {compact ? (
          <>
            <button
              ref={toggleRef}
              type="button"
              aria-expanded={false}
              aria-label={`${texte.miniPlayer.aufklappen}: ${track.title}`}
              className="min-h-11 min-w-0 flex-1 truncate text-left text-sm font-semibold"
              onClick={() => change(true)}
            >
              {track.title}
            </button>
            <button type="button" className="ctl-main" aria-label={playing ? "Pause" : "Abspielen"} onClick={toggle}>
              {playing ? <PauseIcon className="size-5" /> : <PlayIcon className="ml-0.5 size-5" />}
            </button>
            <button type="button" className="ctl" aria-label={texte.miniPlayer.schliessen} onClick={close}>
              <CloseIcon />
            </button>
            <Strip duration={duration} />
          </>
        ) : (
          <>
            <div className="order-1 min-w-0 flex-1 px-1 sm:order-2">
              <div className="flex items-baseline justify-between gap-3">
                <Link href={trackPath(track)} title={texte.miniPlayer.zumTrack} className="min-w-0 truncate text-sm font-semibold hover:underline">
                  {track.title}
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
                aria-label={`${track.title}: Position`}
                aria-valuetext={`${formatTime(current)} von ${formatTime(duration)}`}
                className="seek-range block"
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
              {/* Die Wisch-Geste hat diese Schaltfläche als Alternative (WCAG 2.5.1). */}
              <button ref={toggleRef} type="button" className="ctl sm:hidden!" aria-expanded={true} aria-label={texte.miniPlayer.einklappen} onClick={() => change(false)}>
                <ChevronDownIcon />
              </button>
              <button type="button" className="ctl sm:hidden!" aria-label={texte.miniPlayer.schliessen} onClick={close}>
                <CloseIcon />
              </button>
            </div>

            <button type="button" className="ctl order-3 hidden! shrink-0 sm:grid!" aria-label={texte.miniPlayer.schliessen} onClick={close}>
              <CloseIcon />
            </button>
          </>
        )}
      </section>
    </>
  );
}
