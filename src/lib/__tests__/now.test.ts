import { describe, expect, it } from "vitest";
import { parseNow, parseNowInput, vorZeit } from "@/lib/now-input";

const SLUG = "123e4567-e89b-42d3-a456-426614174000";

describe("parseNowInput", () => {
  it("nimmt Text, BPM und Slug", () => {
    expect(parseNowInput({ text: " Neuer Beat ", bpm: 140, slug: SLUG, hidden: true })).toEqual({ text: "Neuer Beat", bpm: 140, slug: SLUG, hidden: true });
    expect(parseNowInput({ text: "x" })).toEqual({ text: "x", hidden: false });
    expect(parseNowInput({ text: "x", bpm: null, slug: "" })).toEqual({ text: "x", hidden: false });
  });
  it("lehnt Ungültiges ab", () => {
    expect(parseNowInput({ text: "" })).toBeNull();
    expect(parseNowInput({ text: "x".repeat(121) })).toBeNull();
    expect(parseNowInput({ text: "x".repeat(120) })).not.toBeNull();
    expect(parseNowInput({ text: "x", bpm: 20 })).toBeNull();
    expect(parseNowInput({ text: "x", bpm: 140.5 })).toBeNull();
    expect(parseNowInput({ text: "x", slug: "kein-slug" })).toBeNull();
    expect(parseNowInput({ text: "x", hidden: "ja" })).toBeNull();
    expect(parseNowInput({ text: "x", extra: 1 })).toBeNull();
    expect(parseNowInput(null)).toBeNull();
  });
});

describe("parseNow", () => {
  it("braucht ein gültiges updatedAt", () => {
    expect(parseNow({ text: "x", hidden: false, updatedAt: "2026-01-01T00:00:00Z" })).toEqual({ text: "x", hidden: false, updatedAt: "2026-01-01T00:00:00Z" });
    expect(parseNow({ text: "x", hidden: false })).toBeNull();
    expect(parseNow({ text: "x", hidden: false, updatedAt: "nie" })).toBeNull();
  });
});

describe("vorZeit", () => {
  const now = Date.parse("2026-06-10T12:00:00Z");
  const ago = (ms: number) => new Date(now - ms).toISOString();
  it("deutsche Relativangaben", () => {
    expect(vorZeit(ago(10_000), now)).toBe("gerade eben");
    expect(vorZeit(ago(60_000), now)).toBe("vor 1 Minute");
    expect(vorZeit(ago(3 * 3_600_000), now)).toBe("vor 3 Stunden");
    expect(vorZeit(ago(2 * 86_400_000), now)).toBe("vor 2 Tagen");
    expect(vorZeit(ago(86_400_000), now)).toBe("vor 1 Tag");
    expect(vorZeit(ago(14 * 86_400_000), now)).toBe("vor 2 Wochen");
    expect(vorZeit(ago(90 * 86_400_000), now)).toMatch(/^am /);
  });
});
