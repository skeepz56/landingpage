import { describe, expect, it } from "vitest";
import { buildBeats, isBeat, parseDuration, resolveSlug, type Video } from "@/lib/beat-sources";
import type { Beat } from "@/lib/types";

const video = (id: string, title: string, publishedAt: string, extra: Partial<Video> = {}): Video => ({ id, title, publishedAt, ...extra });

describe("isBeat", () => {
  it("lässt normale Beats durch", () => {
    expect(isBeat({ id: "aaaaaaaaaaa", title: "Dark Trap Type Beat", seconds: 150 })).toBe(true);
  });
  it("sortiert Shorts, Remixe und Sample Packs aus", () => {
    expect(isBeat({ id: "aaaaaaaaaaa", title: "Beat", seconds: 45 })).toBe(false);
    expect(isBeat({ id: "aaaaaaaaaaa", title: "Beat #shorts", seconds: 120 })).toBe(false);
    expect(isBeat({ id: "aaaaaaaaaaa", title: "Song (Remix)" })).toBe(false);
    expect(isBeat({ id: "aaaaaaaaaaa", title: "Free Drum Kit" })).toBe(false);
  });
  it("beachtet die Ausschlussliste", () => {
    expect(isBeat({ id: "2qlnK6J39X8", title: "Normaler Titel" })).toBe(false);
  });
});

describe("parseDuration", () => {
  it("liest ISO-8601-Dauern", () => {
    expect(parseDuration("PT2M31S")).toBe(151);
    expect(parseDuration("PT1H")).toBe(3600);
    expect(parseDuration("P1DT1S")).toBe(86401);
    expect(parseDuration("PT45S")).toBe(45);
  });
  it("gibt bei Unsinn undefined", () => {
    expect(parseDuration("")).toBeUndefined();
    expect(parseDuration("2:31")).toBeUndefined();
  });
});

describe("buildBeats", () => {
  it("vergibt bei gleichen Titeln eindeutige Slugs: der ältere behält den kurzen", () => {
    const beats = buildBeats([], [
      video("bbbbbbbbbbb", "Nebula", "2024-02-01T00:00:00Z"),
      video("aaaaaaaaaaa", "Nebula", "2024-01-01T00:00:00Z"),
    ]);
    expect(beats.find((b) => b.id === "aaaaaaaaaaa")?.slug).toBe("nebula");
    expect(beats.find((b) => b.id === "bbbbbbbbbbb")?.slug).toBe("nebula-bbbbbbbbbbb");
  });
  it("sortiert neueste zuerst und filtert Nicht-Beats", () => {
    const beats = buildBeats([], [
      video("aaaaaaaaaaa", "Alt", "2024-01-01T00:00:00Z"),
      video("bbbbbbbbbbb", "Neu", "2024-03-01T00:00:00Z"),
      video("ccccccccccc", "Kurz", "2024-04-01T00:00:00Z", { seconds: 30 }),
    ]);
    expect(beats.map((b) => b.id)).toEqual(["bbbbbbbbbbb", "aaaaaaaaaaa"]);
  });
  it("behält Slug eines Archiv-Beats, Titel kommt von YouTube", () => {
    const archive: Beat[] = [
      { id: "aaaaaaaaaaa", slug: "alt-slug", title: "Alt", youtubeId: "aaaaaaaaaaa", publishedAt: "2024-01-01T00:00:00Z", thumbnail: "/t.jpg", youtubeUrl: "u", free: false },
    ];
    const [beat] = buildBeats(archive, [video("aaaaaaaaaaa", "Neuer Titel", "2024-01-01T00:00:00Z")]);
    expect(beat.slug).toBe("alt-slug");
    expect(beat.title).toBe("Neuer Titel");
  });
  it("nimmt für Titel ohne Buchstaben die Video-ID als Slug", () => {
    const [beat] = buildBeats([], [video("AbCdEfGhIjK", "★★★", "2024-01-01T00:00:00Z")]);
    expect(beat.slug).toBe("abcdefghijk");
  });
});

describe("resolveSlug", () => {
  const beats = buildBeats([], [
    video("aaaaaaaaaaa", "Nebula", "2024-01-01T00:00:00Z"),
    video("bbbbbbbbbbb", "Nebula", "2024-02-01T00:00:00Z"),
  ]);
  it("findet exakte Slugs", () => {
    expect(resolveSlug(beats, "nebula")).toMatchObject({ exact: true, beat: { id: "aaaaaaaaaaa" } });
  });
  it("löst einen Slug mit angehängter Video-ID auf den aktuellen Beat auf", () => {
    expect(resolveSlug(beats, "alter-titel-bbbbbbbbbbb")).toMatchObject({ exact: false, beat: { id: "bbbbbbbbbbb" } });
  });
  it("gibt sonst undefined", () => {
    expect(resolveSlug(beats, "gibt-es-nicht")).toBeUndefined();
  });
});
