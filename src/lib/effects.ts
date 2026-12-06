/**
 * Effekte-Schalter: friert alle Dauerbewegung ein (Lichtfeld, Wärmetitel, Bänder, Equalizer, Kippkarten).
 * "Weniger Bewegung" im System zählt wie angehalten.
 */
import { useSyncExternalStore } from "react";

const KEY = "skeepz:effekte";
const CALM = "(prefers-reduced-motion: reduce)";
const listeners = new Set<() => void>();
let paused: boolean | undefined;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

function isPaused(): boolean {
  if (paused === undefined) {
    try {
      paused = window.localStorage.getItem(KEY) === "0";
    } catch {
      paused = false;
    }
  }
  return paused;
}

function setPaused(next: boolean) {
  paused = next;
  try {
    window.localStorage.setItem(KEY, next ? "0" : "1");
  } catch {
    /* Speicher blockiert */
  }
  listeners.forEach((l) => l());
}

export const effects = {
  subscribe,
  paused: isPaused,
  setPaused,
  still: () => isPaused() || window.matchMedia(CALM).matches,
};

export const usePaused = () => useSyncExternalStore(subscribe, isPaused, () => false);
