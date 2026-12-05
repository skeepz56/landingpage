/**
 * "Reaktiv"-Modus: Die Seite hört dem laufenden WIP-Track zu.
 * Nur eigene Audiodateien lassen sich analysieren, YouTube-iframes nicht.
 */
const KEY = "skeepz:reaktiv";
const listeners = new Set<() => void>();
const connected = new WeakSet<HTMLMediaElement>();

let enabled: boolean | undefined;
let context: AudioContext | null = null;
let analyser: AnalyserNode | null = null;
let bins = new Uint8Array(0);
let playing: HTMLMediaElement | null = null;
let average = 0;
let spread = 0.05;

function connect(element: HTMLMediaElement) {
  if (!context) {
    context = new AudioContext();
    analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.2;
    analyser.connect(context.destination);
    bins = new Uint8Array(analyser.frequencyBinCount);
  }
  if (!connected.has(element)) {
    context.createMediaElementSource(element).connect(analyser!);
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
    if (enabled === undefined) {
      try {
        enabled = window.localStorage.getItem(KEY) === "1";
      } catch {
        enabled = false;
      }
    }
    return enabled;
  },
  toggle() {
    enabled = !reactive.enabled();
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
    // Einmal verbundene Elemente laufen immer über den AudioContext.
    if (connected.has(element) || reactive.enabled()) connect(element);
  },
  stopped(element: HTMLMediaElement) {
    if (playing === element) playing = null;
  },
  /** 0 bis 1: wie stark der Bass gerade über seinem Mittel liegt. */
  punch(): number {
    if (!analyser || !playing || playing.paused) return 0;
    analyser.getByteFrequencyData(bins);
    const level = (bins[1] + bins[2] + bins[3]) / (3 * 255);
    // Nur der Ausschlag über dem laufenden Mittel zählt, sonst klebt es bei lauten Mastern oben.
    average += (level - average) * 0.12;
    const rise = level - average;
    spread = Math.max(0.04, rise, spread * 0.99);
    return Math.max(0, Math.min(1, rise / spread));
  },
};
