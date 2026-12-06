import { describe, expect, it } from "vitest";
import { collabGroups, findCollab, findSeries, seriesGroups, spanText } from "@/lib/groups";
import type { Beat } from "@/lib/types";

const beat = (id: string, publishedAt: string, extra: Partial<Beat> = {}): Beat => ({ id, slug: id, title: id, youtubeId: id, publishedAt, thumbnail: "", youtubeUrl: "", free: false, ...extra });
// neueste zuerst
const beats = [
  beat("c", "2024-03-10T10:00:00Z", { series: "Nacht Schicht", collaborators: [{ name: "Jo", url: "https://example.com/jo" }] }),
  beat("b", "2023-05-10T10:00:00Z", { series: "nacht-schicht", collaborators: [{ name: "Jo" }, { name: "Mo" }] }),
  beat("a", "2023-01-10T10:00:00Z"),
];

describe("Serien und Collabs", () => {
  it("gruppiert über den Adress-Slug", () => {
    const series = seriesGroups(beats);
    expect(series).toHaveLength(1);
    expect(series[0].beats.map((b) => b.id)).toEqual(["c", "b"]);
    expect(findSeries(beats, "nacht-schicht")?.name).toBe("Nacht Schicht");
    expect(findSeries(beats, "gibt-es-nicht")).toBeUndefined();
  });
  it("sammelt Collabs samt Link", () => {
    expect(collabGroups(beats).map((g) => g.slug)).toEqual(["jo", "mo"]);
    expect(findCollab(beats, "jo")?.url).toBe("https://example.com/jo");
    expect(findCollab(beats, "mo")?.url).toBeUndefined();
    expect(findCollab(beats, "jo")?.beats).toHaveLength(2);
  });
  it("ohne Pflege keine Gruppen", () => {
    expect(seriesGroups([beats[2]])).toEqual([]);
    expect(collabGroups([beats[2]])).toEqual([]);
  });
  it("beschreibt den Zeitraum", () => {
    expect(spanText(beats.slice(0, 2))).toBe("Von Mai 2023 bis März 2024");
    expect(spanText([beats[0]])).toBe("März 2024");
    expect(spanText([])).toBe("");
  });
});
