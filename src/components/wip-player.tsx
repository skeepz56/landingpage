"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Waveform, formatTime } from "@/components/waveform";
import { CopyLinkButton, ShareButton } from "@/components/share-button";
import { BackIcon, DownloadIcon, ForwardIcon, NextIcon, PauseIcon, PlayIcon, PrevIcon, VolumeIcon } from "@/components/icons";
import { trackId } from "@/lib/wip-format";
import { texte } from "@/content/texte";
import { decodeAudio } from "@/lib/waveform";
import { ReactHint } from "@/components/now-playing";
import { audioUrl, usePlayer } from "@/components/player-provider";
import type { WaveformData, WipTrack } from "@/lib/types";

const SKIP = 10;

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("de-DE", { day: "2-digit", month: "short", year: "numeric", timeZone: "Europe/Berlin" });

/** Ein Player mit großer Waveform; bei mehreren Tracks darunter die Playlist. */
export function WipPlayer({ tracks, solo }: { tracks: WipTrack[]; /** Einzelseite: Name steht darüber, alles größer. */ solo?: boolean }) {
  const player = usePlayer();
  const { cue, adopt, register, started } = player;
  const controlsRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState(tracks[0].slug);
  const [decoded, setDecoded] = useState<Record<string, WaveformData>>({});

  // Läuft ein Track dieser Seite, zeigt der Player ihn; sonst den zuletzt gewählten.
  const live = tracks.find((t) => t.slug === player.track?.slug);
  const track = (started && live) || tracks.find((t) => t.slug === selected) || tracks[0];
  const index = tracks.indexOf(track);
  const active = player.track?.slug === track.slug;
  const playing = active && player.playing;
  const loading = active && player.loading;
  const failed = active && player.failed;
  const current = active ? player.current : 0;
  const duration = active ? player.duration : (track.duration ?? 0);
  const waveform = track.waveform ?? decoded[track.slug];
  const { level } = player;
  const isList = tracks.length > 1;

  useEffect(() => adopt(tracks), [adopt, tracks]);

  // Nur anmelden, solange die Steuerung wirklich im Bild ist (nicht unter Kopfzeile oder Mini-Leiste).
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    let unregister: (() => void) | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        unregister?.();
        unregister = entry.isIntersecting ? register(tracks) : undefined;
      },
      { rootMargin: "-64px 0px -80px 0px" },
    );
    observer.observe(controls);
    return () => {
      observer.disconnect();
      unregister?.();
    };
  }, [register, tracks]);

  // Solange noch nichts läuft: Track bereitlegen, damit Länge und Position bedienbar sind.
  useEffect(() => {
    if (!started) cue(tracks, track.slug);
  }, [started, cue, tracks, track.slug]);

  // Ältere Uploads ohne gespeicherte Waveform einmalig im Browser analysieren.
  useEffect(() => {
    if (track.waveform || decoded[track.slug]) return;
    const abort = new AbortController();
    fetch(audioUrl(track.slug), { signal: abort.signal })
      .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(new Error(String(res.status)))))
      .then(decodeAudio)
      .then(({ waveform: data }) => setDecoded((all) => ({ ...all, [track.slug]: data })))
      .catch(() => {
        /* Ohne Analyse bleibt die Zeitachse bedienbar. */
      });
    return () => abort.abort();
  }, [track.slug, track.waveform, decoded]);

  function select(next: number, andPlay: boolean) {
    const target = tracks[next];
    if (!target) return;
    setSelected(target.slug);
    // Ohne Autoplay nur umschalten, wenn nicht gerade ein anderer Track läuft.
    if (!andPlay && player.playing) return;
    cue(tracks, target.slug);
    if (andPlay) player.play();
  }

  function toggle() {
    if (active) return player.toggle();
    cue(tracks, track.slug);
    player.play();
  }

  function seek(seconds: number) {
    if (!active) {
      cue(tracks, track.slug);
      player.play();
    }
    player.seek(seconds);
  }

  return (
    <div className="space-y-6">
      <section
        aria-label={`Player: ${texte.stash.id} ${trackId(track.slug)}`}
        className="player halo p-4 sm:p-7"
        data-playing={playing || undefined}
      >
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          {solo ? null : (
            <div className="min-w-0">
              <h2 className="break-words font-mono text-3xl uppercase sm:text-5xl">{texte.stash.id} {trackId(track.slug)}</h2>
              <p className="mt-1 break-words text-muted">{track.title}</p>
            </div>
          )}
          <p className="font-mono text-xs text-muted">
            {track.format.toUpperCase()} · {formatDate(track.uploadedAt)}
          </p>
        </div>

        <div className="mt-6">
          <Waveform tall={solo} data={waveform} current={current} duration={duration} onSeek={seek} label={`${texte.stash.id} ${trackId(track.slug)}: Position`} />
          <div className="mt-1 flex justify-between font-mono text-xs tabular-nums text-muted">
            <span>{formatTime(current)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        <div ref={controlsRef} className="mt-3 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 sm:justify-between">
          <div className="flex items-center gap-1 sm:gap-2">
            {isList ? (
              <button type="button" className="ctl" aria-label="Vorheriger Track" disabled={index === 0} onClick={() => select(index - 1, playing)}>
                <PrevIcon className="size-5" />
              </button>
            ) : null}
            <button type="button" className="ctl" aria-label={`${SKIP} Sekunden zurück`} onClick={() => seek(current - SKIP)}>
              <BackIcon className="size-5" />
            </button>
            <button type="button" className={solo ? "ctl-main ctl-solo" : "ctl-main"} aria-label={playing ? "Pause" : "Abspielen"} aria-busy={loading} onClick={toggle}>
              {playing ? <PauseIcon className={solo ? "size-9" : "size-6"} /> : <PlayIcon className={solo ? "ml-1 size-9" : "ml-0.5 size-6"} />}
            </button>
            <button type="button" className="ctl" aria-label={`${SKIP} Sekunden vor`} onClick={() => seek(current + SKIP)}>
              <ForwardIcon className="size-5" />
            </button>
            {isList ? (
              <button type="button" className="ctl" aria-label="Nächster Track" disabled={index === tracks.length - 1} onClick={() => select(index + 1, playing)}>
                <NextIcon className="size-5" />
              </button>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            <button type="button" className="ctl" aria-label={level === 0 ? "Ton einschalten" : "Stummschalten"} aria-pressed={level === 0} onClick={player.toggleMute}>
              <VolumeIcon level={level} className="size-5" />
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={level}
              onChange={(e) => player.changeVolume(Number(e.target.value))}
              aria-label="Lautstärke"
              aria-valuetext={`${Math.round(level * 100)} Prozent`}
              className="volume-range w-28"
              style={{ "--fill": `${level * 100}%` } as CSSProperties}
            />
          </div>
        </div>

        <p role="status" className={failed || loading ? "mt-2 text-center text-sm text-muted" : "sr-only"}>
          {failed ? <span className="text-danger">{texte.stash.audioFehler}</span> : loading ? "Lädt…" : ""}
        </p>

        {active ? <ReactHint /> : null}

        {track.notes ? <p className="mt-3 max-w-prose whitespace-pre-line text-muted">{track.notes}</p> : null}

        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4">
          <ShareButton path={`/stash/wip/${track.slug}`} title={track.title} />
          {track.download ? (
            <a href={`${audioUrl(track.slug)}?download=1`} className="btn btn-ghost btn-sm">
              <DownloadIcon /> {texte.stash.download}
            </a>
          ) : null}
        </div>
      </section>

      {isList ? (
        <ol aria-label={texte.stash.listeLabel} className="space-y-1">
          {tracks.map((t, i) => {
            const active = i === index;
            return (
              <li key={t.slug} className={`track-row ${active ? "is-active" : ""}`}>
                <button
                  type="button"
                  aria-current={active ? "true" : undefined}
                  aria-label={`${texte.stash.id} ${trackId(t.slug)}, ${t.title} ${active && playing ? "pausieren" : "abspielen"}`}
                  onClick={() => (active ? toggle() : select(i, true))}
                  className="flex min-w-0 flex-1 items-center gap-4 py-3 pl-3 text-left"
                >
                  <span className="grid w-7 shrink-0 place-items-center font-mono text-sm text-muted">
                    {active && playing ? <PauseIcon /> : active ? <PlayIcon /> : i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-mono font-bold">{texte.stash.id} {trackId(t.slug)}</span>
                    <span className="block truncate text-sm text-muted">{t.title}</span>
                    <span className="block font-mono text-xs text-muted">{formatDate(t.uploadedAt)}</span>
                  </span>
                  {t.duration ? <span className="font-mono text-sm tabular-nums text-muted">{formatTime(t.duration)}</span> : null}
                </button>
                <CopyLinkButton path={`/stash/wip/${t.slug}`} title={t.title} />
              </li>
            );
          })}
        </ol>
      ) : null}
    </div>
  );
}
