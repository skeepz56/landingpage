import { describe, expect, it } from "vitest";
import { factsLine, filterOptions, inBucket } from "@/lib/beat-facts";
import type { Beat } from "@/lib/types";

const beat = (id: string, extra: Partial<Beat> = {}): Beat => ({ id, slug: id, title: id, youtubeId: id, publishedAt: "2024-01-01T00:00:00Z", thumbnail: "", youtubeUrl: "", free: false, ...extra });

describe("filterOptions", () => {
  it("zeigt nur vorkommende Optionen", () => {
    expect(filterOptions([beat("a"), beat("b")])).toEqual({ keys: [], moods: [], series: [], buckets: [] });
    const o = filterOptions([beat("a", { bpm: 85, musicalKey: "A Moll", moods: ["Dunkel"], series: "S" }), beat("b", { bpm: 141, musicalKey: "A Moll", moods: ["Chill", "Dunkel"] })]);
    expect(o.keys).toEqual(["A Moll"]);
    expect(o.moods).toEqual(["Chill", "Dunkel"]);
    expect(o.series).toEqual(["S"]);
    expect(o.buckets.map((b) => b.value)).toEqual(["80-99", "140-159"]);
  });
});

describe("inBucket und factsLine", () => {
  it("ordnet BPM ein", () => {
    expect(inBucket(85, "80-99")).toBe(true);
    expect(inBucket(100, "80-99")).toBe(false);
    expect(inBucket(undefined, "80-99")).toBe(false);
    expect(inBucket(90, "kaputt")).toBe(false);
  });
  it("baut die Zeile nur aus vorhandenen Feldern", () => {
    expect(factsLine({})).toBe("");
    expect(factsLine({ bpm: 140, musicalKey: "C Dur", moods: ["Hart", "Dunkel"] })).toBe("140 BPM · C Dur · Hart, Dunkel");
    expect(factsLine({ bpm: 140, moods: ["Hart"] }, false)).toBe("140 BPM");
  });
});
