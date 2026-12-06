import { describe, expect, it } from "vitest";
import { catalogStats, clock, totalHours, wrappedYears, yearMonth, yearStats } from "@/lib/catalog-stats";
import type { Beat } from "@/lib/types";

let n = 0;
const beat = (publishedAt: string, extra: Partial<Beat> = {}): Beat => {
  const id = `id${String(n++).padStart(9, "0")}`;
  return { id, slug: id, title: id, youtubeId: id, publishedAt, thumbnail: "", youtubeUrl: "", free: false, ...extra };
};

describe("yearMonth", () => {
  it("rechnet in Berliner Zeit", () => {
    expect(yearMonth("2023-12-31T23:30:00Z")).toEqual({ year: 2024, month: 1 });
    expect(yearMonth("2024-05-10T10:00:00Z")).toEqual({ year: 2024, month: 5 });
    expect(yearMonth("kaputt")).toBeNull();
  });
});

describe("catalogStats", () => {
  const now = new Date("2024-08-01T12:00:00Z");
  const beats = [
    beat("2024-05-02T10:00:00Z", { bpm: 140, seconds: 150 }),
    beat("2024-05-20T10:00:00Z", { bpm: 140, seconds: 180 }),
    beat("2024-05-25T10:00:00Z", { bpm: 90, seconds: 120 }),
    beat("2024-02-25T10:00:00Z", { bpm: 140, seconds: 200 }),
    beat("2023-11-25T10:00:00Z", { bpm: 90, seconds: 210 }),
  ];
  it("zählt gesamt, dieses Jahr, Stunden, Tempo und Monat", () => {
    const s = catalogStats(beats, now);
    expect(s.total).toBe(5);
    expect(s.thisYear).toBe(4);
    expect(s.hours).toBe(0.2);
    expect(s.topBpm).toEqual({ bpm: 140, count: 3 });
    expect(s.busiestMonth).toEqual({ year: 2024, month: 5, count: 3 });
  });
  it("lässt Tempo unter 5 Beats mit BPM weg", () => {
    expect(catalogStats(beats.slice(0, 4), now).topBpm).toBeUndefined();
    expect(catalogStats([beat("2024-01-01T10:00:00Z")], now).topBpm).toBeUndefined();
  });
  it("lässt Stunden weg, wenn Längen fehlen", () => {
    expect(totalHours([...beats, beat("2022-01-01T10:00:00Z")])).toBeUndefined();
    expect(catalogStats([beat("2022-01-01T10:00:00Z")], now).hours).toBeUndefined();
    expect(totalHours([])).toBeUndefined();
  });
  it("kommt mit leerem Katalog klar", () => {
    expect(catalogStats([], now)).toEqual({ total: 0, thisYear: 0 });
  });
});

describe("Jahresrückblick", () => {
  const beats = [
    beat("2024-05-02T10:00:00Z", { seconds: 150, moods: ["Dunkel", "Hart"] }),
    beat("2024-05-20T10:00:00Z", { seconds: 240, moods: ["Dunkel"] }),
    beat("2024-07-25T10:00:00Z", { seconds: 120 }),
    beat("2023-11-25T10:00:00Z"),
  ];
  it("listet Jahre mit Beats, neueste zuerst", () => {
    expect(wrappedYears(beats)).toEqual([2024, 2023]);
    expect(wrappedYears([])).toEqual([]);
  });
  it("rechnet ein Jahr", () => {
    const s = yearStats(beats, 2024)!;
    expect(s.count).toBe(3);
    expect(s.topMonth).toEqual({ month: 5, count: 2 });
    expect(s.longest?.seconds).toBe(240);
    expect(s.favouriteMood).toEqual({ mood: "Dunkel", count: 2 });
    expect(s.newest.publishedAt).toBe("2024-07-25T10:00:00Z");
  });
  it("lässt Ungepflegtes weg und kennt leere Jahre nicht", () => {
    const s = yearStats(beats, 2023)!;
    expect(s.longest).toBeUndefined();
    expect(s.favouriteMood).toBeUndefined();
    expect(yearStats(beats, 2020)).toBeUndefined();
  });
  it("formatiert Längen", () => {
    expect(clock(185)).toBe("3:05");
  });
});
