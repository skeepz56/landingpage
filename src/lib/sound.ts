/**
 * Klick-Töne (Opt-in, Standard aus, localStorage `skeepz:ton`): ein kurzer, synthetisierter Tape-Tick per Web Audio
 * (Oszillator plus Rauschen, kein Asset). Nie während etwas abgespielt wird (Video oder Stash-Track).
 */
import { useSyncExternalStore } from "react";
import { playback } from "@/lib/playback";

const KEY = "skeepz:ton";
const listeners = new Set<() => void>();
let on: boolean | undefined;
let context: AudioContext | undefined;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

function isOn(): boolean {
  if (on === undefined) {
    try {
      on = window.localStorage.getItem(KEY) === "1";
    } catch {
      on = false;
    }
  }
  return on;
}

function setOn(next: boolean) {
  on = next;
  try {
    window.localStorage.setItem(KEY, next ? "1" : "0");
  } catch {
    /* Speicher blockiert */
  }
  listeners.forEach((l) => l());
}

function somethingPlays(): boolean {
  return playback.get()?.playing === true || Array.from(document.getElementsByTagName("audio")).some((a) => !a.paused);
}

/** Kurzer Tape-Tick: fallender Klickton plus Bandrauschen, rund 50 ms. Tut nichts, wenn der Ton aus ist oder etwas läuft. */
export function tick() {
  if (!isOn() || somethingPlays()) return;
  try {
    const Context = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Context) return;
    context ??= new Context();
    if (context.state === "suspended") void context.resume();
    const t = context.currentTime;
    const master = context.createGain();
    master.gain.value = 0.5;
    master.connect(context.destination);

    const osc = context.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(1400, t);
    osc.frequency.exponentialRampToValueAtTime(380, t + 0.04);
    const env = context.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(0.16, t + 0.003);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    osc.connect(env).connect(master);
    osc.start(t);
    osc.stop(t + 0.06);

    const length = Math.floor(context.sampleRate * 0.03);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 2;
    const noise = context.createBufferSource();
    noise.buffer = buffer;
    const high = context.createBiquadFilter();
    high.type = "highpass";
    high.frequency.value = 2500;
    const level = context.createGain();
    level.gain.value = 0.25;
    noise.connect(high).connect(level).connect(master);
    noise.start(t);
  } catch {
    /* Web Audio nicht verfügbar */
  }
}

export const sound = { subscribe, enabled: isOn, setEnabled: setOn };
export const useSoundOn = () => useSyncExternalStore(subscribe, isOn, () => false);
