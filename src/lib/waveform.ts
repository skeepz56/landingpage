import type { WaveformData } from "@/lib/types";

export const WAVEFORM_BUCKETS = 1200;

/** Spreizt Werte auf ihren Dynamikbereich (0–1), damit auch laute Master Struktur zeigen. */
function stretch(values: number[], gamma: number): number[] {
  const sorted = [...values].sort((a, b) => a - b);
  const floor = (sorted[Math.floor(sorted.length * 0.05)] ?? 0) * 0.7;
  const high = sorted[sorted.length - 1] ?? 0;
  const span = high - floor;
  return values.map((v) => (span > 0 ? Math.pow(Math.max(0, v - floor) / span, gamma) : 0));
}

/**
 * peak: Außenform, überwiegend Bassband (Kicks/808) plus Gesamtpegel.
 * rms: innerer Kern aus dem Gesamtpegel.
 */
export function analyse(channels: Float32Array[], sampleRate: number, buckets = WAVEFORM_BUCKETS): WaveformData {
  const length = channels[0]?.length ?? 0;
  const full = new Array<number>(buckets).fill(0);
  const low = new Array<number>(buckets).fill(0);
  // Zweistufiger Tiefpass bei 150 Hz.
  const k = 1 - Math.exp((-2 * Math.PI * 150) / sampleRate);
  const state = channels.map(() => [0, 0]);

  for (let i = 0; i < buckets; i++) {
    const start = Math.floor((i * length) / buckets);
    const end = Math.floor(((i + 1) * length) / buckets);
    let sum = 0;
    let sumLow = 0;
    let count = 0;
    channels.forEach((data, c) => {
      const s = state[c];
      for (let j = start; j < end; j++) {
        const v = data[j];
        s[0] += k * (v - s[0]);
        s[1] += k * (s[0] - s[1]);
        sum += v * v;
        sumLow += s[1] * s[1];
        count++;
      }
    });
    if (count) {
      full[i] = Math.sqrt(sum / count);
      low[i] = Math.sqrt(sumLow / count);
    }
  }

  // Ein Anteil linearer Pegel hält leise Intros und Outros sichtbar.
  const keepQuiet = (values: number[], gamma: number) => {
    const max = values.reduce((m, v) => Math.max(m, v), 0) || 1;
    return stretch(values, gamma).map((v, i) => 0.75 * v + 0.25 * (values[i] / max));
  };
  const body = keepQuiet(full, 1.5);
  const bass = keepQuiet(low, 1.3);
  const byte = (v: number) => Math.round(Math.min(1, v) * 255);
  return {
    peak: body.map((v, i) => byte(0.7 * bass[i] + 0.3 * v)),
    rms: body.map((v, i) => byte(0.5 * Math.min(v, 0.7 * bass[i] + 0.3 * v))),
  };
}

export async function decodeAudio(buffer: ArrayBuffer): Promise<{ waveform: WaveformData; duration: number }> {
  const ctx = new AudioContext();
  try {
    const audio = await ctx.decodeAudioData(buffer);
    const channels = Array.from({ length: audio.numberOfChannels }, (_, i) => audio.getChannelData(i));
    return { waveform: analyse(channels, audio.sampleRate), duration: audio.duration };
  } finally {
    await ctx.close();
  }
}
