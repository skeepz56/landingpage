/**
 * React-Modus: Die Seite reagiert auf laufende Musik.
 * WIP-Tracks: Puls aus der gespeicherten Waveform (Bassband) an der Abspielposition. YouTube-iframes geben keinen Ton heraus;
 * dort läuft ein Puls im Tempo des Beats, synchron zu Play, Pause und Position.
 */
import { effects } from "@/lib/effects";
import type { WaveformData } from "@/lib/types";

const KEY = "skeepz:reaktiv";
const listeners = new Set<() => void>();

let enabled: boolean | undefined;
/** true: beim Abspielen von selbst angegangen (dann erklärt die Seite den Schalter). */
let automatic = false;
let playing: HTMLMediaElement | null = null;
/** Gespeicherte Waveform des laufenden WIP-Tracks (Bassband), daraus kommt der Puls. */
let waveform: WaveformData | undefined;
let smoothed = 0;
const stored = (): string | null => {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

/** Standardtempo, wenn für ein Video keine BPM eingetragen sind (siehe content/bpm.ts). */
const DEFAULT_BPM = 140;
/** Ohne bekanntes Tempo etwas weicher anschlagen, damit ein falsches Tempo nicht aufdringlich wirkt. */
const GUESSED_GAIN = 0.75;

/** Laufendes YouTube-Video: Position `time` (s) zum Zeitpunkt `at` (ms). */
let video: { id: string; time: number; at: number; bpm: number } | null = null;
/** Zuletzt bekannte Position des Videos, falls der Player nach einer Pause keine Zeit mehr liefert. */
let lastKnown: { id: string; time: number } | null = null;

/**
 * Puls aus der gespeicherten Waveform an der Abspielposition: kein Web-Audio-Umweg, damit iOS im Hintergrund
 * und bei gesperrtem Bildschirm weiterspielt. Anschlag sofort, Abklingen weich.
 */
function waveformPunch(audio: HTMLMediaElement): number {
  const peak = waveform!.peak;
  const pos = Math.min(peak.length - 1, Math.max(0, (audio.currentTime / audio.duration) * peak.length - 0.5));
  const i = Math.floor(pos);
  const value = (peak[i] + (peak[Math.min(peak.length - 1, i + 1)] - peak[i]) * (pos - i)) / 255;
  const hit = Math.pow(value, 2);
  smoothed = Math.max(hit, smoothed * 0.9);
  return smoothed;
}

export const reactive = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
  enabled(): boolean {
    if (enabled === undefined) enabled = stored() === "1";
    return enabled;
  },
  /** Hinweis zum Schalter zeigen? */
  hint: () => automatic && reactive.enabled() && !effects.still(),
  /** Beim ersten Abspielen einschalten, außer es wurde schon bewusst gewählt oder Bewegung ist aus. */
  autoOn() {
    if (reactive.enabled() || stored() !== null || effects.still()) return;
    enabled = true;
    automatic = true;
    listeners.forEach((l) => l());
  },
  toggle() {
    enabled = !reactive.enabled();
    automatic = false;
    // Wer React einschaltet, will Bewegung sehen.
    if (enabled && effects.paused()) effects.setPaused(false);
    try {
      window.localStorage.setItem(KEY, enabled ? "1" : "0");
    } catch {
      /* Speicher blockiert */
    }
    listeners.forEach((l) => l());
  },
  /** Läuft gerade Musik (WIP-Track oder Video)? Dann darf die Seite flüssiger animieren. */
  active: () => !!video || (!!playing && !playing.paused),
  /** Vom Player bei jedem Start aufgerufen. */
  playing(element: HTMLMediaElement) {
    playing = element;
    reactive.autoOn();
  },
  /** Waveform des bereitgelegten Tracks (oder undefined). */
  track(data: WaveformData | undefined) {
    waveform = data;
    smoothed = 0;
  },
  stopped(element: HTMLMediaElement) {
    if (playing === element) playing = null;
  },
  /**
   * Video läuft: Position melden. Ohne `time` (Player liefert keine Zeit) läuft die Position ab der
   * letzten bekannten Zeit mit der Uhr weiter, ganz ohne Angabe ab Sekunde 0.
   */
  videoPlaying(id: string, time: number | undefined, bpm: number) {
    const now = performance.now();
    if (time === undefined) {
      if (video?.id === id) time = video.time + (now - video.at) / 1000;
      else time = lastKnown?.id === id ? lastKnown.time : 0;
    }
    video = { id, time, bpm, at: now };
  },
  videoStopped(id: string) {
    if (video?.id === id) {
      lastKnown = { id, time: video.time + (performance.now() - video.at) / 1000 };
      video = null;
    }
  },
  /** 0 bis 1: Bass-Pegel, auf seinen aktuellen Dynamikbereich gespreizt. bpm 0 = Tempo unbekannt. */
  punch(): number {
    if (effects.paused()) return 0;
    if (!waveform || !playing || playing.paused || !(playing.duration > 0)) {
      if (!video) return 0;
      const seconds = video.time + (performance.now() - video.at) / 1000;
      // Unbekanntes Tempo (0): Standardtempo, etwas gedämpft, damit der Puls spürbar bleibt.
      const known = video.bpm > 0;
      const beats = (seconds * (known ? video.bpm : DEFAULT_BPM)) / 60;
      // Anschlag auf jeder Zählzeit, die Eins eines Takts am stärksten.
      const hit = Math.exp(-(beats % 1) * 4) * (Math.floor(beats) % 4 === 0 ? 1 : 0.65);
      return known ? hit : hit * GUESSED_GAIN;
    }
    return waveformPunch(playing);
  },
};
