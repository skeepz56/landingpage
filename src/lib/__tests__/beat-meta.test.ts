import { describe, expect, it } from "vitest";
import { KEYS, MOODS, nameSlug, parseBeatMeta, parseBeatMetaEntry, parseHttpsUrl } from "@/lib/beat-meta";
import { applyBeatMeta } from "@/lib/beat-sources";
import type { Beat } from "@/lib/types";

describe("parseBeatMetaEntry", () => {
  it("nimmt gültige Angaben und lässt Leeres weg", () => {
    expect(
      parseBeatMetaEntry({ bpm: 140, key: "C# Dur", moods: [MOODS[0], MOODS[1]], series: " Nachtschicht ", collaborators: [{ name: "Jo", url: "https://example.com/jo" }, { name: "Mo" }] }),
    ).toEqual({ bpm: 140, key: "C# Dur", moods: [MOODS[0], MOODS[1]], series: "Nachtschicht", collaborators: [{ name: "Jo", url: "https://example.com/jo" }, { name: "Mo" }] });
    expect(parseBeatMetaEntry({ bpm: "", key: null, moods: [], series: "  ", collaborators: [] })).toEqual({});
    expect(parseBeatMetaEntry({})).toEqual({});
  });
  it("prüft BPM 40 bis 220", () => {
    expect(parseBeatMetaEntry({ bpm: 40 })).toEqual({ bpm: 40 });
    expect(parseBeatMetaEntry({ bpm: 220 })).toEqual({ bpm: 220 });
    for (const bpm of [39, 221, 140.5, "140", NaN]) expect(parseBeatMetaEntry({ bpm })).toBeNull();
  });
  it("nimmt nur Tonarten aus der festen Liste", () => {
    expect(KEYS).toContain("A Moll");
    expect(parseBeatMetaEntry({ key: "A Moll" })).toEqual({ key: "A Moll" });
    expect(parseBeatMetaEntry({ key: "H Moll" })).toBeNull();
    expect(parseBeatMetaEntry({ key: "a moll" })).toBeNull();
  });
  it("begrenzt Stimmungen auf die Liste, höchstens 5, ohne Doppelte", () => {
    expect(parseBeatMetaEntry({ moods: MOODS.slice(0, 5) })).not.toBeNull();
    expect(parseBeatMetaEntry({ moods: MOODS.slice(0, 6) })).toBeNull();
    expect(parseBeatMetaEntry({ moods: ["Erfunden"] })).toBeNull();
    expect(parseBeatMetaEntry({ moods: [MOODS[0], MOODS[0]] })).toBeNull();
  });
  it("begrenzt Serie und Collabs, URLs nur https", () => {
    expect(parseBeatMetaEntry({ series: "x".repeat(40) })).not.toBeNull();
    expect(parseBeatMetaEntry({ series: "x".repeat(41) })).toBeNull();
    const six = Array.from({ length: 6 }, (_, i) => ({ name: `A${i}` }));
    expect(parseBeatMetaEntry({ collaborators: six.slice(0, 5) })).not.toBeNull();
    expect(parseBeatMetaEntry({ collaborators: six })).toBeNull();
    expect(parseBeatMetaEntry({ collaborators: [{ name: "" }] })).toBeNull();
    expect(parseBeatMetaEntry({ collaborators: [{ name: "A", url: "http://example.com" }] })).toBeNull();
    expect(parseBeatMetaEntry({ collaborators: [{ name: "A", url: "javascript:alert(1)" }] })).toBeNull();
    expect(parseBeatMetaEntry({ collaborators: [{ name: "A", url: "https://u:p@example.com" }] })).toBeNull();
  });
  it("lehnt Unbekanntes und falsche Typen ab", () => {
    expect(parseBeatMetaEntry({ extra: 1 })).toBeNull();
    expect(parseBeatMetaEntry(null)).toBeNull();
    expect(parseBeatMetaEntry([])).toBeNull();
    expect(parseBeatMetaEntry({ moods: "Dunkel" })).toBeNull();
  });
});

describe("parseBeatMeta und applyBeatMeta", () => {
  const beat = (id: string): Beat => ({ id, slug: id, title: id, youtubeId: id, publishedAt: "2024-01-01T00:00:00Z", thumbnail: "", youtubeUrl: "", free: false });
  it("verwirft ungültige Einträge und Schlüssel", () => {
    expect(parseBeatMeta({ aaaaaaaaaaa: { bpm: 120 }, bbbbbbbbbbb: { bpm: 5 }, kurz: { bpm: 120 }, ccccccccccc: {} })).toEqual({ aaaaaaaaaaa: { bpm: 120 } });
    expect(parseBeatMeta(null)).toEqual({});
  });
  it("legt Angaben auf den Beat und erfindet nichts", () => {
    const [a, b] = applyBeatMeta([beat("aaaaaaaaaaa"), beat("bbbbbbbbbbb")], { aaaaaaaaaaa: { bpm: 90, key: "A Moll", series: "S" } });
    expect(a).toMatchObject({ bpm: 90, musicalKey: "A Moll", series: "S" });
    expect(b.bpm).toBeUndefined();
    expect(b.musicalKey).toBeUndefined();
    expect(b.moods).toBeUndefined();
  });
});

describe("nameSlug und parseHttpsUrl", () => {
  it("macht Namen adressierbar", () => {
    expect(nameSlug("Nacht-Schicht Vol. 2")).toBe("nacht-schicht-vol-2");
    expect(nameSlug("Müller & Söhne")).toBe("mueller-soehne");
  });
  it("lässt nur https zu", () => {
    expect(parseHttpsUrl("https://example.com/x")).toBe("https://example.com/x");
    expect(parseHttpsUrl("ftp://example.com")).toBeNull();
    expect(parseHttpsUrl(5)).toBeNull();
  });
});
