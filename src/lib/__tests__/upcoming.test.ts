import { describe, expect, it } from "vitest";
import { classifyUpcoming, formatCountdown, parseUpcoming, parseUpcomingInput, RELEASED_DAYS } from "@/lib/upcoming";
import type { Beat } from "@/lib/types";

const SLUG = "123e4567-e89b-42d3-a456-426614174000";
const entry = (id: string, name: string, date: string, extra = {}) => ({ id, name, date, ...extra });
const beat = (title: string, id = "aaaaaaaaaaa"): Beat => ({ id, slug: id, title, youtubeId: id, publishedAt: "2024-01-01T00:00:00Z", thumbnail: "", youtubeUrl: "", free: false });
const NOW = Date.parse("2024-06-01T12:00:00Z");

describe("parseUpcomingInput", () => {
  it("nimmt gültige Einträge, normalisiert Name und Datum", () => {
    expect(parseUpcomingInput([{ id: "a1", name: " Nebula ", date: "2030-01-01T10:00:00+01:00", slug: SLUG }])).toEqual([
      { id: "a1", name: "Nebula", date: "2030-01-01T09:00:00.000Z", slug: SLUG },
    ]);
    expect(parseUpcomingInput([])).toEqual([]);
  });
  it("lehnt Ungültiges ab", () => {
    expect(parseUpcomingInput(null)).toBeNull();
    expect(parseUpcomingInput([{ id: "a1", name: "", date: "2030-01-01" }])).toBeNull();
    expect(parseUpcomingInput([{ id: "a1", name: "x".repeat(61), date: "2030-01-01" }])).toBeNull();
    expect(parseUpcomingInput([{ id: "a1", name: "x", date: "irgendwann" }])).toBeNull();
    expect(parseUpcomingInput([{ id: "a1", name: "x", date: "2030-01-01", slug: "kein-slug" }])).toBeNull();
    expect(parseUpcomingInput([{ id: "a1", name: "x", date: "2030-01-01", extra: 1 }])).toBeNull();
    expect(parseUpcomingInput([{ id: "a1", name: "x", date: "2030-01-01" }, { id: "a1", name: "y", date: "2030-01-01" }])).toBeNull();
    expect(parseUpcomingInput(Array.from({ length: 11 }, (_, i) => entry(`i${i}`, "x", "2030-01-01")))).toBeNull();
    expect(parseUpcomingInput(Array.from({ length: 10 }, (_, i) => entry(`i${i}`, "x", "2030-01-01")))).not.toBeNull();
  });
  it("liest Gespeichertes mit updatedAt", () => {
    expect(parseUpcoming({ items: [], updatedAt: "2024-01-01T00:00:00Z" })).toEqual({ items: [], updatedAt: "2024-01-01T00:00:00Z" });
    expect(parseUpcoming({ items: [] })).toBeNull();
  });
});

describe("formatCountdown", () => {
  it("zeigt Tage und Uhrzeit", () => {
    expect(formatCountdown(3 * 86400_000 + 4 * 3600_000 + 12 * 60_000 + 9_000)).toBe("3 Tage 04:12:09");
    expect(formatCountdown(86400_000)).toBe("1 Tag 00:00:00");
    expect(formatCountdown(59 * 60_000 + 3_000)).toBe("00:59:03");
    expect(formatCountdown(-5000)).toBe("00:00:00");
  });
});

describe("classifyUpcoming", () => {
  const entries = [
    entry("late", "Spät", "2024-09-01T00:00:00Z"),
    entry("soon", "Bald", "2024-06-10T00:00:00Z"),
    entry("done", "Nebula", "2024-05-30T00:00:00Z"),
    entry("gone", "Verschwunden", "2024-05-30T00:00:00Z"),
  ];
  it("sortiert Kommendes, ersetzt Abgelaufenes mit Beat durch Link, blendet den Rest aus", () => {
    const view = classifyUpcoming(entries, [beat("Skeepz - Nebula")], NOW);
    expect(view.upcoming.map((e) => e.id)).toEqual(["soon", "late"]);
    expect(view.released.map((r) => r.entry.id)).toEqual(["done"]);
  });
  it("vergleicht Namen ohne Groß-/Kleinschreibung und Sonderzeichen", () => {
    expect(classifyUpcoming([entry("d", " nebula! ", "2024-05-30T00:00:00Z")], [beat("Skeepz - Nebula")], NOW).released).toHaveLength(1);
  });
  it("blendet Abgelaufenes nach 30 Tagen auch mit Beat aus", () => {
    const old = new Date(NOW - (RELEASED_DAYS + 1) * 86400_000).toISOString();
    expect(classifyUpcoming([entry("d", "Nebula", old)], [beat("Skeepz - Nebula")], NOW).released).toEqual([]);
  });
});
