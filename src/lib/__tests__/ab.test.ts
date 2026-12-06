import { describe, expect, it } from "vitest";
import { AB_MIN_GAIN, fadeVolumes, loudnessGains, needsResync } from "@/lib/ab";
import { analyse } from "@/lib/waveform-analyse";
import { parseMeta } from "@/lib/wip-meta";

const SLUG = "123e4567-e89b-42d3-a456-426614174000";

describe("loudnessGains", () => {
  it("gleicht auf die leisere Version an, nie nach oben", () => {
    expect(loudnessGains(0.2, 0.1)).toEqual({ a: 0.5, b: 1 });
    expect(loudnessGains(0.1, 0.2)).toEqual({ a: 1, b: 0.5 });
    expect(loudnessGains(0.15, 0.15)).toEqual({ a: 1, b: 1 });
  });

  it("begrenzt die Absenkung auf −20 dB", () => {
    expect(loudnessGains(1, 0.01)).toEqual({ a: AB_MIN_GAIN, b: 1 });
  });

  it("null, wenn eine Lautheit fehlt oder ungültig ist", () => {
    expect(loudnessGains(undefined, 0.1)).toBeNull();
    expect(loudnessGains(0.1, undefined)).toBeNull();
    expect(loudnessGains(0, 0.1)).toBeNull();
    expect(loudnessGains(Number.NaN, 0.1)).toBeNull();
  });
});

describe("fadeVolumes", () => {
  it("überblendet von A nach B und wendet die Faktoren an", () => {
    const gains = { a: 0.5, b: 1 };
    expect(fadeVolumes(0.8, gains, "a", "b", 0)).toEqual({ a: 0.4, b: 0 });
    expect(fadeVolumes(0.8, gains, "a", "b", 0.5)).toEqual({ a: 0.2, b: 0.4 });
    expect(fadeVolumes(0.8, gains, "a", "b", 1)).toEqual({ a: 0, b: 0.8 });
    expect(fadeVolumes(0.8, null, "b", "a", 1)).toEqual({ a: 0.8, b: 0 });
    expect(fadeVolumes(0.8, null, "a", "a", 1)).toEqual({ a: 0.8, b: 0 });
  });
  it("klemmt den Fortschritt", () => {
    expect(fadeVolumes(1, null, "a", "b", 7)).toEqual({ a: 0, b: 1 });
    expect(fadeVolumes(1, null, "a", "b", -1)).toEqual({ a: 1, b: 0 });
  });
});

describe("needsResync", () => {
  it("zieht erst bei Abweichung über 50 ms nach", () => {
    expect(needsResync(10, 10.04)).toBe(false);
    expect(needsResync(10, 10.2)).toBe(true);
    expect(needsResync(10, 9.9)).toBe(true);
  });
});

describe("Lautheit aus der Waveform-Analyse", () => {
  const sine = (amp: number, n = 22050) => Float32Array.from({ length: n }, (_, i) => amp * Math.sin((2 * Math.PI * 440 * i) / 11025));

  it("liefert den Gesamt-RMS (Sinus: Amplitude / √2) und bleibt rückwärtskompatibel", () => {
    const quiet = analyse([sine(0.1)], 11025, 100);
    const loud = analyse([sine(0.4)], 11025, 100);
    expect(quiet.loudness).toBeCloseTo(0.1 / Math.SQRT2, 3);
    expect(loud.loudness).toBeCloseTo(0.4 / Math.SQRT2, 3);
    expect(quiet.peak).toHaveLength(100);
    expect(quiet.rms).toHaveLength(100);
    const gains = loudnessGains(quiet.loudness, loud.loudness)!;
    expect(gains.b).toBeCloseTo(0.25, 2);
    expect(gains.a).toBe(1);
  });

  it("Stille ergibt keine Lautheit-Angleichung", () => {
    expect(analyse([new Float32Array(1000)], 11025, 10).loudness).toBe(0);
    expect(loudnessGains(0, 0.1)).toBeNull();
  });

  it("alte meta.json ohne loudness liest sich weiter, neue behält den Wert", () => {
    const legacy = parseMeta(SLUG, { title: "T", uploadedAt: "2024-01-01T00:00:00Z", format: "wav" })!;
    expect(legacy.versions[0].loudness).toBeUndefined();
    const next = parseMeta(SLUG, {
      title: "T",
      uploadedAt: "2024-01-01T00:00:00Z",
      format: "wav",
      versions: [{ n: 1, format: "wav", uploadedAt: "2024-01-01T00:00:00Z", loudness: 0.12 }, { n: 2, format: "wav", uploadedAt: "2024-01-02T00:00:00Z", loudness: -1 }],
    })!;
    expect(next.versions[0].loudness).toBe(0.12);
    expect(next.versions[1].loudness).toBeUndefined();
  });
});
