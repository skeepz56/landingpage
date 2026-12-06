import { describe, expect, it } from "vitest";
import { buildTimeline } from "@/lib/timeline";
import type { Beat } from "@/lib/types";

/** `count` Beats, einer je 5 Tage ab 2022-01-01, neueste zuerst (wie der Katalog). */
function catalog(count: number): Beat[] {
  const start = Date.UTC(2022, 0, 1, 12);
  return Array.from({ length: count }, (_, i) => {
    const id = `b${String(i).padStart(10, "0")}`;
    return { id, slug: id, title: id, youtubeId: id, publishedAt: new Date(start + i * 5 * 86400_000).toISOString(), thumbnail: "", youtubeUrl: "", free: false } as Beat;
  }).reverse();
}

describe("buildTimeline", () => {
  it("gruppiert nach Jahr aufsteigend mit Anzahl und erstem Beat", () => {
    const years = buildTimeline(catalog(120));
    expect(years.map((y) => y.year)).toEqual([2022, 2023]);
    expect(years.reduce((sum, y) => sum + y.count, 0)).toBe(120);
    expect(years[0].first?.id).toBe("b0000000000");
  });
  it("setzt erste Veröffentlichung und Meilensteine (50., 100.)", () => {
    const items = buildTimeline(catalog(120)).flatMap((y) => y.items);
    expect(items.map((i) => (i.kind === "manual" ? i.kind : `${i.kind}:${i.n}`))).toEqual(["first:1", "milestone:50", "milestone:100"]);
  });
  it("mischt Handeinträge ein, auch in Jahren ohne Beats, und überspringt Ungültiges", () => {
    const years = buildTimeline(catalog(3), [
      { datum: "2022-01-20", titel: "Auftritt", text: "  Live  " },
      { datum: "2019-06-01", titel: "Anfang" },
      { datum: "kein-datum", titel: "x" },
      { datum: "2022-02-30x", titel: "y" },
      { datum: "2022-03-01", titel: "  " },
    ]);
    expect(years.map((y) => y.year)).toEqual([2019, 2022]);
    expect(years[0]).toMatchObject({ count: 0, items: [{ kind: "manual", title: "Anfang" }] });
    expect(years[1].items.map((i) => i.kind)).toEqual(["first", "manual"]);
    expect(years[1].items[1]).toMatchObject({ title: "Auftritt", text: "Live" });
  });
  it("ohne Beats und Einträge ist die Story leer", () => {
    expect(buildTimeline([])).toEqual([]);
  });
});
