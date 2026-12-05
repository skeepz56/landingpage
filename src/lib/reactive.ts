/**
 * "Reaktiv"-Modus: Die Seite hört dem laufenden WIP-Track zu.
 * Nur eigene Audiodateien lassen sich analysieren, YouTube-iframes nicht.
 */
const KEY = "skeepz:reaktiv";
const listeners = new Set<() => void>();
const connected = new WeakSet<HTMLMediaElement>();

let enabled: boolean | undefined;
let context: AudioContext | null = null;
let input: BiquadFilterNode | null = null;
let analyser: AnalyserNode | null = null;
let samples = new Float32Array(0);
let playing: HTMLMediaElement | null = null;
let floor = 1;
let ceiling = 0;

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
  /** 0 bis 1: Bass-Pegel, auf seinen aktuellen Dynamikbereich gespreizt. */
  punch(): number {
    if (!analyser || !playing || playing.paused) return 0;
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
