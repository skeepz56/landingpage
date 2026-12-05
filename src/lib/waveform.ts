import type { WaveformData } from "@/lib/types";

export const WAVEFORM_BUCKETS = 1600;

/** Spitzenwert + RMS je Abschnitt über alle Kanäle, auf den lautesten Peak normiert. */
export function analyse(channels: Float32Array[], buckets = WAVEFORM_BUCKETS): WaveformData {
  const length = channels[0]?.length ?? 0;
  const peak = new Array<number>(buckets).fill(0);
  const rms = new Array<number>(buckets).fill(0);
  let loudest = 0;
  for (let i = 0; i < buckets; i++) {
    const start = Math.floor((i * length) / buckets);
    const end = Math.max(start + 1, Math.floor(((i + 1) * length) / buckets));
    let max = 0;
    let sum = 0;
    let count = 0;
    for (const data of channels) {
      for (let j = start; j < end && j < length; j++) {
        const v = Math.abs(data[j]);
        if (v > max) max = v;
        sum += v * v;
        count++;
      }
    }
    peak[i] = max;
    rms[i] = count ? Math.sqrt(sum / count) : 0;
    if (max > loudest) loudest = max;
  }
  const scale = (v: number) => (loudest ? Math.round((v / loudest) * 255) : 0);
  return { peak: peak.map(scale), rms: rms.map(scale) };
}

export async function decodeAudio(buffer: ArrayBuffer): Promise<{ waveform: WaveformData; duration: number }> {
  const ctx = new AudioContext();
  try {
    const audio = await ctx.decodeAudioData(buffer);
    const channels = Array.from({ length: audio.numberOfChannels }, (_, i) => audio.getChannelData(i));
    return { waveform: analyse(channels), duration: audio.duration };
  } finally {
    await ctx.close();
  }
}
