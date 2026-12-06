/// <reference lib="webworker" />
import { analyse } from "@/lib/waveform-analyse";
import type { WaveformData } from "@/lib/types";

export interface WaveformRequest {
  channels: Float32Array[];
  sampleRate: number;
}
export type WaveformResponse = { waveform: WaveformData } | { error: string };

self.onmessage = (event: MessageEvent<WaveformRequest>) => {
  try {
    const { channels, sampleRate } = event.data;
    self.postMessage({ waveform: analyse(channels, sampleRate) } satisfies WaveformResponse);
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : "Analyse fehlgeschlagen" } satisfies WaveformResponse);
  }
};
