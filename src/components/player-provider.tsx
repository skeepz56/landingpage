"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { reactive } from "@/lib/reactive";
import { playback } from "@/lib/playback";
import { sendListen } from "@/lib/listen-client";
import type { WipTrack } from "@/lib/types";
import { siteConfig } from "@/config/site";

const VOLUME_KEY = "skeepz:wip-volume";

/**
 * Player-Kürzel. Sie gelten nur mit Fokus im Player oder in der Mini-Leiste (WCAG 2.1.4). Die Kürzel-Übersicht (`?`)
 * leitet ihre Liste hieraus ab; die Seek-Tasten setzt `waveform.tsx` um, hier stehen sie nur für die Anzeige.
 */
const KEY_TOGGLE = ["k", " "] as const;
const KEY_MUTE = ["m"] as const;
export const PLAYER_SHORTCUTS = [
  { action: "toggle", keys: KEY_TOGGLE },
  { action: "ab", keys: ["a", "b"] },
  { action: "mute", keys: KEY_MUTE },
  { action: "seek", keys: ["ArrowLeft", "ArrowRight"] },
  { action: "seekBig", keys: ["PageDown", "PageUp"] },
  { action: "edges", keys: ["Home", "End"] },
] as const;
/** Wird beim Start eines WIP-Tracks gefeuert, damit YouTube-Videos pausieren. */
export const WIP_PLAY_EVENT = "skeepz:wip-play";

/**
 * Mit `k` (persönlicher Link) hängt der Token an, mit `v` die Version; ohne beides bleibt es die offene Adresse
 * (= aktuelle Version).
 */
export const audioUrl = (slug: string, k?: string, v?: number, t?: string) => {
  const query = [k && `k=${k}`, v && `v=${v}`, t && `t=${t}`].filter(Boolean).join("&");
  return `/stash/wip/${slug}/audio${query ? `?${query}` : ""}`;
};

export const audioDownloadUrl = (slug: string, k?: string, v?: number) => `${audioUrl(slug, k, v)}${k || v ? "&" : "?"}download=1`;

/** Download-Adresse eines freigegebenen Anhangs; `k` (persönlicher Link) oder `t` (Tape) belegen den Zugang, wenn der offene Link aus ist. */
export const fileUrl = (slug: string, name: string, k?: string, t?: string) => {
  const query = [k && `k=${k}`, t && `t=${t}`].filter(Boolean).join("&");
  return `/stash/wip/${slug}/files/${encodeURIComponent(name)}${query ? `?${query}` : ""}`;
};

/** Adresse der Track-Seite: persönlicher Link, Tape oder offene Adresse. */
export const trackPath = (t: { slug: string; shareToken?: string; tapeId?: string }) =>
  t.shareToken ? `/s/${t.shareToken}` : t.tapeId ? `/t/${t.tapeId}` : `/stash/wip/${t.slug}`;

/**
 * Wiedergabeposition als externer Store: Nur Zeitanzeige, Waveform und Mini-Leiste lesen sie
 * (per useSyncExternalStore), alle anderen Komponenten rendern nicht pro Frame.
 */
let position = 0;
const positionListeners = new Set<() => void>();
export const playerTime = {
  get: () => position,
  set(next: number) {
    if (next === position) return;
    position = next;
    positionListeners.forEach((l) => l());
  },
  subscribe(listener: () => void) {
    positionListeners.add(listener);
    return () => void positionListeners.delete(listener);
  },
};

export const usePlayerTime = () => useSyncExternalStore(playerTime.subscribe, playerTime.get, () => 0);

/** Position für Sperrbildschirm und Medientasten. */
function syncPosition(audio: HTMLAudioElement) {
  if (!("mediaSession" in navigator) || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
  try {
    navigator.mediaSession.setPositionState({
      duration: audio.duration,
      position: Math.min(audio.currentTime, audio.duration),
      playbackRate: audio.playbackRate || 1,
    });
  } catch {
    /* Browser ohne setPositionState */
  }
}

function usePlayerInternals() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const slugRef = useRef<string | null>(null);
  /** Adresse des geladenen Audios: dieselbe Kennung kann eine andere Version sein. */
  const srcRef = useRef<string | null>(null);
  const queueRef = useRef<WipTrack[]>([]);
  const lastSync = useRef(0);
  /** Hörzähler: pro geladenem Track einmal Start und je Meilenstein einmal (Seek zählt nicht). */
  const listenRef = useRef<{ slug: string; k?: string; t?: string; sent: Set<string>; last: number } | null>(null);
  const [slug, setSlug] = useState<string | null>(null);
  const [queue, setQueue] = useState<WipTrack[]>([]);
  /** true, sobald etwas abgespielt wurde (bis die Mini-Leiste geschlossen wird). */
  const [started, setStarted] = useState(false);
  /** Slugs der großen Player, deren Steuerung gerade im Bild ist. */
  const [shown, setShown] = useState<string[][]>([]);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  /** true, wenn der Track bis zum Ende lief und nichts Weiteres folgt. */
  const [ended, setEnded] = useState(false);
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
    queueRef.current = list;
    setQueue(list);
    const wanted = list.find((t) => t.slug === next);
    const src = audioUrl(next, wanted?.shareToken, wanted?.audioVersion, wanted?.tapeId);
    if (slugRef.current === next && srcRef.current === src && !audio.error) return;
    slugRef.current = next;
    srcRef.current = src;
    setSlug(next);
    playerTime.set(0);
    setMediaDuration(undefined);
    setFailed(false);
    setEnded(false);
    listenRef.current = { slug: next, k: wanted?.shareToken, t: wanted?.tapeId, sent: new Set(), last: 0 };
    audio.src = src;
    reactive.track(wanted?.waveform);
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
    setEnded(false);
    playerTime.set(t);
    syncPosition(audio);
  }, []);

  /** Vor oder zurück in der Playlist. */
  const step = useCallback(
    (delta: number, andPlay: boolean) => {
      const list = queueRef.current;
      const next = list[list.findIndex((t) => t.slug === slugRef.current) + delta];
      if (!next) return;
      cue(list, next.slug);
      if (andPlay) play();
    },
    [cue, play],
  );

  const close = useCallback(() => {
    pause();
    setStarted(false);
  }, [pause]);

  /** Zurück in der Playlist: Vor/Zurück wieder über alle Tracks. */
  const adopt = useCallback((list: WipTrack[]) => {
    if (list.length > 1 && list.some((t) => t.slug === slugRef.current)) {
      queueRef.current = list;
      setQueue(list);
    }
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

  // Flüssige Positionsanzeige (timeupdate feuert nur wenige Male pro Sekunde); nur der Store ändert sich.
  useEffect(() => {
    if (!playing) return;
    let frame = requestAnimationFrame(function tick() {
      if (audioRef.current) playerTime.set(audioRef.current.currentTime);
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  // Sperrbildschirm und Medientasten.
  const hasTrack = !!track;
  const multi = queue.length > 1;
  useEffect(() => {
    if (!track || !("mediaSession" in navigator)) return;
    const session = navigator.mediaSession;
    const audio = audioRef.current;
    session.metadata = new MediaMetadata({
      title: track.title,
      artist: siteConfig.name,
      artwork: [{ src: `${trackPath(track)}/opengraph-image`, sizes: "1200x630", type: "image/png" }],
    });
    const handlers: [MediaSessionAction, MediaSessionActionHandler | null][] = [
      ["play", play],
      ["pause", pause],
      ["seekto", (d) => d.seekTime != null && seek(d.seekTime)],
      ["seekbackward", (d) => seek((audio?.currentTime ?? 0) - (d.seekOffset ?? 10))],
      ["seekforward", (d) => seek((audio?.currentTime ?? 0) + (d.seekOffset ?? 10))],
      ["previoustrack", multi ? () => step(-1, true) : null],
      ["nexttrack", multi ? () => step(1, true) : null],
    ];
    for (const [action, handler] of handlers) {
      try {
        session.setActionHandler(action, handler);
      } catch {
        /* Aktion nicht unterstützt */
      }
    }
  }, [track, multi, play, pause, seek, step]);

  useEffect(() => {
    if ("mediaSession" in navigator) {
      navigator.mediaSession.playbackState = hasTrack ? (playing ? "playing" : "paused") : "none";
    }
  }, [hasTrack, playing]);

  // K / Leertaste = Play, M = Stumm; nur mit Fokus im Player oder in der Mini-Leiste (WCAG 2.1.4).
  useEffect(() => {
    if (!hasTrack) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      const isToggle = (KEY_TOGGLE as readonly string[]).includes(key);
      const isMute = (KEY_MUTE as readonly string[]).includes(key);
      if ((!isToggle && !isMute) || playback.get()?.playing) return;
      const target = e.target as Element;
      if (!target.closest?.(".player, .mini-player")) return;
      const control = target.closest(
        "button, a, input, textarea, select, summary, [contenteditable], [role=button], [role=slider], [role=option]",
      );
      // Auf Links und Eingabefeldern gehört die Taste dem Element; Leertaste auf Knöpfen löst den Knopf aus.
      if (control && (control.matches("a, input, textarea, select") || (key === " " && control.matches("button")))) return;
      if (isMute) toggleMute();
      else toggle();
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hasTrack, toggle, toggleMute]);

  const element = (
    <audio
      ref={audioRef}
      preload="none"
      onPlay={(e) => {
        const l = listenRef.current;
        if (l && !l.sent.has("start")) {
          l.sent.add("start");
          sendListen(l.slug, l.k, "start", l.t);
        }
        reactive.playing(e.currentTarget);
        window.dispatchEvent(new Event(WIP_PLAY_EVENT));
        setStarted(true);
        setPlaying(true);
        setFailed(false);
        setEnded(false);
        syncPosition(e.currentTarget);
      }}
      onPause={(e) => {
        reactive.stopped(e.currentTarget);
        setPlaying(false);
        setLoading(false);
        syncPosition(e.currentTarget);
      }}
      onEmptied={() => { setPlaying(false); setLoading(false); }}
      onWaiting={() => setLoading(true)}
      onPlaying={() => setLoading(false)}
      onCanPlay={() => setLoading(false)}
      onError={() => { setFailed(true); setPlaying(false); setLoading(false); }}
      onLoadedMetadata={(e) => {
        if (Number.isFinite(e.currentTarget.duration)) setMediaDuration(e.currentTarget.duration);
        syncPosition(e.currentTarget);
      }}
      onTimeUpdate={(e) => {
        playerTime.set(e.currentTarget.currentTime);
        const l = listenRef.current;
        const { currentTime, duration: total } = e.currentTarget;
        if (l && Number.isFinite(total) && total > 0) {
          // Große Sprünge sind Seeks: übersprungene Meilensteine zählen nicht.
          const natural = Math.abs(currentTime - l.last) < 2.5;
          l.last = currentTime;
          for (const m of ["25", "50", "75"] as const) {
            if (currentTime / total >= Number(m) / 100 && !l.sent.has(m)) {
              l.sent.add(m);
              if (natural) sendListen(l.slug, l.k, m, l.t);
            }
          }
        }
        const now = performance.now();
        if (now - lastSync.current > 1000) {
          lastSync.current = now;
          syncPosition(e.currentTarget);
        }
      }}
      onEnded={() => {
        const l = listenRef.current;
        if (l && !l.sent.has("100")) {
          l.sent.add("100");
          sendListen(l.slug, l.k, "100", l.t);
        }
        const list = queueRef.current;
        const hasNext = list.findIndex((t) => t.slug === slugRef.current) < list.length - 1;
        if (hasNext) step(1, true);
        else setEnded(true);
      }}
    />
  );

  const isShown = slug != null && shown.some((slugs) => slugs.includes(slug));

  const actions = useMemo(
    () => ({ cue, play, pause, toggle, seek, step, close, adopt, register, changeVolume, toggleMute, setMuted }),
    [cue, play, pause, toggle, seek, step, close, adopt, register, changeVolume, toggleMute, setMuted],
  );
  const state = useMemo(
    () => ({ queue, index, track, started, isShown, playing, loading, failed, ended, duration, volume, muted, level }),
    [queue, index, track, started, isShown, playing, loading, failed, ended, duration, volume, muted, level],
  );

  return { element, actions, state };
}

type Actions = ReturnType<typeof usePlayerInternals>["actions"];
type State = ReturnType<typeof usePlayerInternals>["state"];

const ActionsContext = createContext<Actions | null>(null);
const StateContext = createContext<State | null>(null);

/** Nur Steuerung: stabil, rendert nie wegen Position oder Zustand neu. */
export function usePlayerActions() {
  const actions = useContext(ActionsContext);
  if (!actions) throw new Error("usePlayerActions braucht den PlayerProvider");
  return actions;
}

/** Zustand ohne Position; die Zeit kommt über `usePlayerTime`. */
export function usePlayerSnapshot() {
  const state = useContext(StateContext);
  if (!state) throw new Error("usePlayerSnapshot braucht den PlayerProvider");
  return state;
}

export function usePlayer() {
  return { ...usePlayerSnapshot(), ...usePlayerActions() };
}

/** Liegt im Root-Layout, damit der Ton beim Seitenwechsel weiterläuft. */
export function PlayerProvider({ children }: { children: ReactNode }) {
  const { element, actions, state } = usePlayerInternals();
  return (
    <ActionsContext.Provider value={actions}>
      <StateContext.Provider value={state}>
        {children}
        {element}
      </StateContext.Provider>
    </ActionsContext.Provider>
  );
}
