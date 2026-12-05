"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Waveform, formatTime } from "@/components/waveform";
import { ShareButton } from "@/components/share-button";
import { BackIcon, DownloadIcon, ForwardIcon, NextIcon, PauseIcon, PlayIcon, PrevIcon, VolumeIcon } from "@/components/icons";
import { decodeAudio } from "@/lib/waveform";
import { reactive } from "@/lib/reactive";
import type { WaveformData, WipTrack } from "@/lib/types";
import { siteConfig } from "@/config/site";

const VOLUME_KEY = "skeepz:wip-volume";
const SKIP = 10;

const audioUrl = (slug: string) => `/ids/wip/${slug}/audio`;
const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("de-DE", { day: "2-digit", month: "short", year: "numeric", timeZone: "Europe/Berlin" });

/** Ein Player mit großer Waveform; bei mehreren Tracks darunter die Playlist. */
export function WipPlayer({ tracks }: { tracks: WipTrack[] }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const autoplay = useRef(false);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [current, setCurrent] = useState(0);
  const [mediaDuration, setMediaDuration] = useState<number>();
  const [volume, setVolume] = useState(0.85);
  const [muted, setMuted] = useState(false);
  const [decoded, setDecoded] = useState<Record<string, WaveformData>>({});

  const track = tracks[Math.min(index, tracks.length - 1)];
  const duration = mediaDuration ?? track.duration ?? 0;
  const waveform = track.waveform ?? decoded[track.slug];
  const level = muted ? 0 : volume;
  const isList = tracks.length > 1;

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

  useEffect(() => {
    // Nach dem Mount lesen, damit Server- und Client-HTML übereinstimmen.
    const id = window.setTimeout(() => {
      try {
        const stored = Number(window.localStorage.getItem(VOLUME_KEY) ?? NaN);
        if (stored >= 0 && stored <= 1) setVolume(stored);
      } catch {
        /* Speicher blockiert */
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  // Metadaten (oder ein Ladefehler) können schon vor der Hydration eingetroffen sein.
  useEffect(() => {
    const id = window.setTimeout(() => {
      const audio = audioRef.current;
      if (!audio) return;
      if (audio.readyState >= 1 && Number.isFinite(audio.duration)) setMediaDuration(audio.duration);
      if (audio.error) setFailed(true);
    }, 0);
    return () => window.clearTimeout(id);
  }, [track.slug]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
    audio.muted = muted;
  }, [volume, muted]);

  const play = useCallback(() => {
    audioRef.current?.play().catch(() => setPlaying(false));
  }, []);

  const toggle = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) play();
    else audio.pause();
  }, [play]);

  const seek = useCallback(
    (seconds: number) => {
      const audio = audioRef.current;
      if (!audio) return;
      const t = Math.min(Math.max(0, seconds), duration || seconds);
      audio.currentTime = t;
      setCurrent(t);
    },
    [duration],
  );

  const select = useCallback(
    (next: number, andPlay: boolean) => {
      if (next < 0 || next >= tracks.length) return;
      autoplay.current = andPlay;
      setIndex(next);
      setCurrent(0);
      setMediaDuration(undefined);
      setFailed(false);
    },
    [tracks.length],
  );

  useEffect(() => {
    if (!autoplay.current) return;
    autoplay.current = false;
    play();
  }, [index, play]);

  // Flüssige Positionsanzeige (timeupdate feuert nur wenige Male pro Sekunde).
  useEffect(() => {
    if (!playing) return;
    let frame = requestAnimationFrame(function tick() {
      if (audioRef.current) setCurrent(audioRef.current.currentTime);
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  // Sperrbildschirm und Medientasten.
  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title: track.title, artist: siteConfig.name });
    navigator.mediaSession.setActionHandler("play", play);
    navigator.mediaSession.setActionHandler("pause", () => audioRef.current?.pause());
    navigator.mediaSession.setActionHandler("previoustrack", () => select(index - 1, true));
    navigator.mediaSession.setActionHandler("nexttrack", () => select(index + 1, true));
  }, [track.title, index, play, select]);

  function changeVolume(v: number) {
    setVolume(v);
    setMuted(false);
    try {
      window.localStorage.setItem(VOLUME_KEY, String(v));
    } catch {
      /* Speicher blockiert */
    }
  }

  function toggleMute() {
    if (level === 0 && volume === 0) changeVolume(0.85);
    else setMuted((m) => !m);
  }

  return (
    <div className="space-y-6">
      <section
        aria-label={`Player: ${track.title}`}
        className="player halo p-4 sm:p-7"
        onKeyDown={(e) => {
          const target = e.target as HTMLElement;
          if (target.closest("input, a")) return;
          if (e.key === "m") toggleMute();
          else if (e.key === "k" || (e.key === " " && !target.closest("button"))) toggle();
          else return;
          e.preventDefault();
        }}
      >
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <h2 className="min-w-0 break-words text-2xl sm:text-4xl">{track.title}</h2>
          <p className="font-mono text-xs text-muted">
            {track.format.toUpperCase()} · {formatDate(track.uploadedAt)}
          </p>
        </div>

        <div className="mt-6">
          <Waveform data={waveform} current={current} duration={duration} onSeek={seek} label={`${track.title}: Position`} />
          <div className="mt-1 flex justify-between font-mono text-xs tabular-nums text-muted">
            <span>{formatTime(current)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 sm:justify-between">
          <div className="flex items-center gap-1 sm:gap-2">
            {isList ? (
              <button type="button" className="ctl" aria-label="Vorheriger Track" disabled={index === 0} onClick={() => select(index - 1, playing)}>
                <PrevIcon className="size-5" />
              </button>
            ) : null}
            <button type="button" className="ctl" aria-label={`${SKIP} Sekunden zurück`} onClick={() => seek(current - SKIP)}>
              <BackIcon className="size-5" />
            </button>
            <button type="button" className="ctl-main" aria-label={playing ? "Pause" : "Abspielen"} aria-busy={loading} onClick={toggle}>
              {playing ? <PauseIcon className="size-6" /> : <PlayIcon className="ml-0.5 size-6" />}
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
            <button type="button" className="ctl" aria-label={level === 0 ? "Ton einschalten" : "Stummschalten"} aria-pressed={level === 0} onClick={toggleMute}>
              <VolumeIcon level={level} className="size-5" />
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={level}
              onChange={(e) => changeVolume(Number(e.target.value))}
              aria-label="Lautstärke"
              aria-valuetext={`${Math.round(level * 100)} Prozent`}
              className="volume-range w-28"
              style={{ "--fill": `${level * 100}%` } as CSSProperties}
            />
          </div>
        </div>

        <p role="status" className={failed || loading ? "mt-2 text-center text-sm text-muted" : "sr-only"}>
          {failed ? <span className="text-danger">Audio konnte nicht geladen werden. Seite neu laden und erneut versuchen.</span> : loading ? "Lädt…" : ""}
        </p>

        {track.notes ? <p className="mt-3 max-w-prose whitespace-pre-line text-muted">{track.notes}</p> : null}

        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4">
          <ShareButton path={`/ids/wip/${track.slug}`} title={track.title} />
          {track.download ? (
            <a href={`${audioUrl(track.slug)}?download=1`} className="btn btn-ghost btn-sm">
              <DownloadIcon /> Herunterladen
            </a>
          ) : null}
        </div>

        <audio
          ref={audioRef}
          src={audioUrl(track.slug)}
          preload="metadata"
          onPlay={(e) => { reactive.playing(e.currentTarget); setPlaying(true); setFailed(false); }}
          onPause={(e) => { reactive.stopped(e.currentTarget); setPlaying(false); setLoading(false); }}
          onWaiting={() => setLoading(true)}
          onPlaying={() => setLoading(false)}
          onCanPlay={() => setLoading(false)}
          onError={() => { setFailed(true); setPlaying(false); setLoading(false); }}
          onLoadedMetadata={(e) => Number.isFinite(e.currentTarget.duration) && setMediaDuration(e.currentTarget.duration)}
          onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
          onEnded={() => select(index + 1, true)}
        />
      </section>

      {isList ? (
        <ol aria-label="Alle WIP-Tracks" className="space-y-1">
          {tracks.map((t, i) => {
            const active = i === index;
            return (
              <li key={t.slug} className={`track-row ${active ? "is-active" : ""}`}>
                <button
                  type="button"
                  aria-current={active ? "true" : undefined}
                  aria-label={`${t.title} ${active && playing ? "pausieren" : "abspielen"}`}
                  onClick={() => (active ? toggle() : select(i, true))}
                  className="flex min-w-0 flex-1 items-center gap-4 py-3 pl-3 text-left"
                >
                  <span className="grid w-7 shrink-0 place-items-center font-mono text-sm text-muted">
                    {active && playing ? <PauseIcon /> : active ? <PlayIcon /> : i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{t.title}</span>
                    <span className="block font-mono text-xs text-muted">{formatDate(t.uploadedAt)}</span>
                  </span>
                  {t.duration ? <span className="font-mono text-sm tabular-nums text-muted">{formatTime(t.duration)}</span> : null}
                </button>
                <Link href={`/ids/wip/${t.slug}`} className="shrink-0 px-3 py-3 text-sm text-muted underline-offset-4 hover:text-ink hover:underline">
                  Link
                </Link>
              </li>
            );
          })}
        </ol>
      ) : null}
    </div>
  );
}
