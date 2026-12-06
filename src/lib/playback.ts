/** Es läuft immer höchstens ein YouTube-Video: Wer startet, entlädt das vorherige. */
import { useSyncExternalStore } from "react";

/** `playing` bleibt undefined, bis der Player von YouTube seinen Zustand meldet. */
type Video = { id: string; title?: string; playing?: boolean; /** Läuft im Radio: den Player hält die Radio-Leiste, nicht die Karte des Beats. */ radio?: boolean } | null;

let current: Video = null;
/** true, sobald in dieser Sitzung irgendein Video gestartet wurde. */
let everStarted = false;
const listeners = new Set<() => void>();
const endedListeners = new Set<(id: string) => void>();

function set(next: Video) {
  current = next;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const playback = {
  get: () => current,
  subscribe,
  /** Ohne `radio` übernimmt die Karte des Beats den Player (auch von einem laufenden Radio-Beat). */
  start(id: string, title?: string, radio = false) {
    everStarted = true;
    if (current?.id !== id || !!current.radio !== radio) set({ id, title, ...(radio ? { radio } : {}) });
  },
  setPlaying(id: string, playing: boolean) {
    if (current?.id === id && current.playing !== playing) set({ ...current, playing });
  },
  /** Beendet das Video unbedingt (Radio-Stopp). */
  stop(id: string) {
    if (current?.id === id) set(null);
  },
  /** Karte verschwindet: beendet das Video, außer das Radio hält es. */
  release(id: string) {
    if (current?.id === id && !current.radio) set(null);
  },
  ended(id: string) {
    endedListeners.forEach((l) => l(id));
  },
  onEnded(listener: (id: string) => void) {
    endedListeners.add(listener);
    return () => void endedListeners.delete(listener);
  },
};

export const useEverStarted = () => useSyncExternalStore(subscribe, () => everStarted, () => false);
export const useVideo = () => useSyncExternalStore(subscribe, playback.get, () => null);
