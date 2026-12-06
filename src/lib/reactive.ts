/**
 * React-Modus: Die Seite reagiert auf laufende Musik.
 * WIP-Tracks werden echt analysiert. YouTube-iframes geben keinen Ton heraus;
 * dort läuft ein Puls im Tempo des Beats, synchron zu Play, Pause und Position.
 */
import { effects } from "@/lib/effects";

const KEY = "skeepz:reaktiv";
const listeners = new Set<() => void>();
const connected = new WeakSet<HTMLMediaElement>();

let enabled: boolean | undefined;
/** true: beim Abspielen von selbst angegangen (dann erklärt die Seite den Schalter). */
let automatic = false;
let context: AudioContext | null = null;
let input: BiquadFilterNode | null = null;
let analyser: AnalyserNode | null = null;
let samples = new Float32Array(0);
let playing: HTMLMediaElement | null = null;
let floor = 1;
let ceiling = 0;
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

function connect(element: HTMLMediaElement) {
  if (!context) {
    context = new AudioContext();
    // Messzweig: Tiefpass auf Kicks und 808, wird nicht ausgegeben.
    input = context.createBiquadFilter();
    input.type = "lowpass";
    input.frequency.value = 150;
    analyser = context.createAnalyser();
    analyser.fftSize = 2048;
    input.connect(analyser);
    samples = new Float32Array(analyser.fftSize);
  }
  if (!connected.has(element)) {
    const source = context.createMediaElementSource(element);
    source.connect(context.destination);
    source.connect(input!);
    connected.add(element);
  }
  void context.resume();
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
    if (playing) connect(playing);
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
    if (enabled && playing) connect(playing);
    listeners.forEach((l) => l());
  },
  /** Vom Player bei jedem Start aufgerufen. */
  playing(element: HTMLMediaElement) {
    playing = element;
    reactive.autoOn();
    // Einmal verbundene Elemente laufen immer über den AudioContext.
    if (connected.has(element) || reactive.enabled()) connect(element);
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
    if (!analyser || !playing || playing.paused) {
      if (!video) return 0;
      const seconds = video.time + (performance.now() - video.at) / 1000;
      // Unbekanntes Tempo (0): Standardtempo, etwas gedämpft, damit der Puls spürbar bleibt.
      const known = video.bpm > 0;
      const beats = (seconds * (known ? video.bpm : DEFAULT_BPM)) / 60;
      // Anschlag auf jeder Zählzeit, die Eins eines Takts am stärksten.
      const hit = Math.exp(-(beats % 1) * 4) * (Math.floor(beats) % 4 === 0 ? 1 : 0.65);
      return known ? hit : hit * GUESSED_GAIN;
    }
    analyser.getFloatTimeDomainData(samples);
    let sum = 0;
    for (const v of samples) sum += v * v;
    const level = Math.sqrt(sum / samples.length);
    floor = Math.min(level, floor + 0.002);
    ceiling = Math.max(level, ceiling * 0.994);
    const range = ceiling - floor;
    return range > 0.01 ? Math.pow((level - floor) / range, 2) : 0;
  },
};
