import { analyse } from "@/lib/waveform-analyse";
import type { WaveformData } from "@/lib/types";

/** Niedrige Rate genügt: Waveform und Bassband (unter 150 Hz) brauchen keine hohen Frequenzen. */
const ANALYSIS_RATE = 11025;

/** Analyse im Web Worker, damit die Oberfläche bei langen Dateien nicht hängt; ohne Worker synchron. */
function analyseOffThread(channels: Float32Array[], sampleRate: number): Promise<WaveformData> {
  if (typeof Worker === "undefined") return Promise.resolve(analyse(channels, sampleRate));
  return new Promise((resolve, reject) => {
    let worker: Worker;
    try {
      worker = new Worker(new URL("./waveform.worker.ts", import.meta.url));
    } catch {
      resolve(analyse(channels, sampleRate));
      return;
    }
    worker.onmessage = (event: MessageEvent<{ waveform?: WaveformData; error?: string }>) => {
      worker.terminate();
      if (event.data.waveform) resolve(event.data.waveform);
      else reject(new Error(event.data.error ?? "Analyse fehlgeschlagen"));
    };
    // Worker nicht ladbar (z. B. strenge CSP): synchron rechnen.
    worker.onerror = () => {
      worker.terminate();
      resolve(analyse(channels, sampleRate));
    };
    worker.postMessage({ channels, sampleRate });
  });
}

/** Dekodiert mit niedriger Rate (OfflineAudioContext, Rückfall AudioContext) und analysiert im Worker. */
export async function decodeAudio(buffer: ArrayBuffer): Promise<{ waveform: WaveformData; duration: number }> {
  let offline: OfflineAudioContext | null = null;
  try {
    offline = new OfflineAudioContext(1, 1, ANALYSIS_RATE);
  } catch {
    // Browser ohne diese Rate: normaler AudioContext (volle Rate).
  }
  let audio: AudioBuffer;
  if (offline) audio = await offline.decodeAudioData(buffer);
  else {
    const ctx = new AudioContext();
    try {
      audio = await ctx.decodeAudioData(buffer);
    } finally {
      await ctx.close();
    }
  }
  const channels = Array.from({ length: audio.numberOfChannels }, (_, i) => audio.getChannelData(i));
  return { waveform: await analyseOffThread(channels, audio.sampleRate), duration: audio.duration };
}
