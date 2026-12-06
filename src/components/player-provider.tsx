"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { reactive } from "@/lib/reactive";
import { playback } from "@/lib/playback";
import type { WipTrack } from "@/lib/types";
import { siteConfig } from "@/config/site";

const VOLUME_KEY = "skeepz:wip-volume";
/** Wird beim Start eines WIP-Tracks gefeuert, damit YouTube-Videos pausieren. */
export const WIP_PLAY_EVENT = "skeepz:wip-play";

export const audioUrl = (slug: string) => `/stash/wip/${slug}/audio`;

function usePlayerState() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const slugRef = useRef<string | null>(null);
  const [slug, setSlug] = useState<string | null>(null);
  const [queue, setQueue] = useState<WipTrack[]>([]);
  /** true, sobald etwas abgespielt wurde (bis die Mini-Leiste geschlossen wird). */
  const [started, setStarted] = useState(false);
  /** Slugs der großen Player, deren Steuerung gerade im Bild ist. */
  const [shown, setShown] = useState<string[][]>([]);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [current, setCurrent] = useState(0);
  const [mediaDuration, setMediaDuration] = useState<number>();
  const [volume, setVolume] = useState(0.85);
  const [muted, setMuted] = useState(false);

  const index = queue.findIndex((t) => t.slug === slug);
  const track = index >= 0 ? queue[index] : undefined;
  const duration = mediaDuration ?? track?.duration ?? 0;

  /** Track bereitlegen, ohne ihn zu starten. */
  const cue = useCallback((list: WipTrack[], next: string) => {
    const audio = audioRef.current;
    if (!audio) return;
    setQueue(list);
    if (slugRef.current === next && !audio.error) return;
    slugRef.current = next;
    setSlug(next);
    setCurrent(0);
    setMediaDuration(undefined);
    setFailed(false);
    audio.src = audioUrl(next);
  }, []);

  const play = useCallback(() => {
    audioRef.current?.play().catch(() => setPlaying(false));
  }, []);

  const pause = useCallback(() => audioRef.current?.pause(), []);

  const toggle = useCallback(() => {
    if (audioRef.current?.paused) play();
    else pause();
  }, [play, pause]);

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const t = Math.min(Math.max(0, seconds), Number.isFinite(audio.duration) ? audio.duration : seconds);
    audio.currentTime = t;
    setCurrent(t);
  }, []);

  /** Vor oder zurück in der Playlist. */
  const step = useCallback(
    (delta: number, andPlay: boolean) => {
      const next = queue[queue.findIndex((t) => t.slug === slugRef.current) + delta];
      if (!next) return;
      cue(queue, next.slug);
      if (andPlay) play();
    },
    [queue, cue, play],
  );

  const close = useCallback(() => {
    pause();
    setStarted(false);
  }, [pause]);

  /** Zurück in der Playlist: Vor/Zurück wieder über alle Tracks. */
  const adopt = useCallback((list: WipTrack[]) => {
    if (list.length > 1 && list.some((t) => t.slug === slugRef.current)) setQueue(list);
  }, []);

  /** Meldet einen sichtbaren großen Player an; so lange braucht es keine Mini-Leiste. */
  const register = useCallback((list: WipTrack[]) => {
    const slugs = list.map((t) => t.slug);
    setShown((all) => [...all, slugs]);
    return () => setShown((all) => all.filter((entry) => entry !== slugs));
  }, []);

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

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
    audio.muted = muted;
  }, [volume, muted]);

  const changeVolume = useCallback((v: number) => {
    setVolume(v);
    setMuted(false);
    try {
      window.localStorage.setItem(VOLUME_KEY, String(v));
    } catch {
      /* Speicher blockiert */
    }
  }, []);

  const level = muted ? 0 : volume;
  const toggleMute = useCallback(() => {
    if (volume === 0) changeVolume(0.85);
    else setMuted((m) => !m);
  }, [volume, changeVolume]);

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
    if (!track || !("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title: track.title, artist: siteConfig.name });
    navigator.mediaSession.setActionHandler("play", play);
    navigator.mediaSession.setActionHandler("pause", pause);
    navigator.mediaSession.setActionHandler("previoustrack", () => step(-1, true));
    navigator.mediaSession.setActionHandler("nexttrack", () => step(1, true));
  }, [track, play, pause, step]);

  // K / Leertaste = Play, M = Stumm; überall, solange man nicht tippt oder auf einem Bedienelement steht.
  const hasTrack = !!track;
  const inView = shown.length > 0;
  useEffect(() => {
    if (!hasTrack) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if ((key !== "k" && key !== "m" && key !== " ") || playback.get()?.playing) return;
      // Nur mit großem Player auf der Seite oder laufender Mini-Leiste.
      const big = [...document.querySelectorAll<HTMLElement>("section.player")].some((el) => el.offsetParent);
      if (!started && !big) return;
      // Leertaste scrollt weiter, solange die Steuerung nicht im Bild ist und nichts gestartet wurde.
      if (key === " " && !started && !inView) return;
      const control = (e.target as Element).closest?.(
        "button, a, input, textarea, select, summary, [contenteditable], [role=button], [role=slider], [role=option]",
      );
      if (control) {
        // Innerhalb des Players gelten K und M auch auf Knöpfen und der Waveform.
        if (!control.closest(".player") || control.matches("a, input, textarea, select")) return;
        if (key === " " && control.matches("button")) return;
      }
      if (key === "m") toggleMute();
      else toggle();
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hasTrack, started, inView, toggle, toggleMute]);

  const element = (
    <audio
      ref={audioRef}
      preload="metadata"
      onPlay={(e) => {
        reactive.playing(e.currentTarget);
        window.dispatchEvent(new Event(WIP_PLAY_EVENT));
        setStarted(true);
        setPlaying(true);
        setFailed(false);
      }}
      onPause={(e) => { reactive.stopped(e.currentTarget); setPlaying(false); setLoading(false); }}
      onEmptied={() => { setPlaying(false); setLoading(false); }}
      onWaiting={() => setLoading(true)}
      onPlaying={() => setLoading(false)}
      onCanPlay={() => setLoading(false)}
      onError={() => { setFailed(true); setPlaying(false); setLoading(false); }}
      onLoadedMetadata={(e) => Number.isFinite(e.currentTarget.duration) && setMediaDuration(e.currentTarget.duration)}
      onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
      onEnded={() => step(1, true)}
    />
  );

  const isShown = slug != null && shown.some((slugs) => slugs.includes(slug));

  return {
    element,
    value: {
      queue, index, track, started, isShown, playing, loading, failed, current, duration, volume, level,
      cue, play, pause, toggle, seek, step, close, adopt, register, changeVolume, toggleMute,
    },
  };
}

const PlayerContext = createContext<ReturnType<typeof usePlayerState>["value"] | null>(null);

export function usePlayer() {
  const player = useContext(PlayerContext);
  if (!player) throw new Error("usePlayer braucht den PlayerProvider");
  return player;
}

/** Liegt im Root-Layout, damit der Ton beim Seitenwechsel weiterläuft. */
export function PlayerProvider({ children }: { children: ReactNode }) {
  const { element, value } = usePlayerState();
  return (
    <PlayerContext.Provider value={value}>
      {children}
      {element}
    </PlayerContext.Provider>
  );
}
