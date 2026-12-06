import { describe, expect, it } from "vitest";
import { parseFields } from "@/lib/wip-input";
import { isSlug, isToken, parseVersionPath, versionPathFor } from "@/lib/wip-format";
import { currentVersion, nextVersionNumber, parseMeta, withCurrent, withVersion, withoutVersion } from "@/lib/wip-meta";
import { parseShareInput, shareStatus, type Share } from "@/lib/shares";
import { ohneWip } from "@/components/analytics";

const SLUG = "123e4567-e89b-42d3-a456-426614174000";
const TOKEN = "AAAAAAAAAAAAAAAAAAAAAA";

describe("isSlug / isToken", () => {
  it("prüft das Format", () => {
    expect(isSlug(SLUG)).toBe(true);
    expect(isSlug("ungueltig")).toBe(false);
    expect(isSlug(42)).toBe(false);
    expect(isToken(TOKEN)).toBe(true);
    expect(isToken("zu-kurz")).toBe(false);
    expect(isToken(`${TOKEN}A`)).toBe(false);
  });
});

describe("parseFields", () => {
  it("nimmt gültige Felder und trimmt", () => {
    expect(parseFields({ title: "  Titel ", notes: " n ", download: true, listed: false, openLink: true })).toEqual({
      title: "Titel",
      notes: "n",
      download: true,
      listed: false,
      openLink: true,
    });
  });
  it("lehnt Unbekanntes, falsche Typen und leere oder zu lange Werte ab", () => {
    expect(parseFields({ title: "" })).toBeNull();
    expect(parseFields({ title: "x".repeat(201) })).toBeNull();
    expect(parseFields({ notes: "x".repeat(1001) })).toBeNull();
    expect(parseFields({ download: "ja" })).toBeNull();
    expect(parseFields({ unbekannt: 1 })).toBeNull();
    expect(parseFields([])).toBeNull();
    expect(parseFields(null)).toBeNull();
  });
});

describe("parseVersionPath", () => {
  it("erkennt v1 und spätere Versionen", () => {
    expect(parseVersionPath(versionPathFor(SLUG, 1, "wav"))).toEqual({ slug: SLUG, n: 1, format: "wav" });
    expect(parseVersionPath(versionPathFor(SLUG, 3, "mp3"))).toEqual({ slug: SLUG, n: 3, format: "mp3" });
  });
  it("lehnt fremde Pfade ab", () => {
    expect(parseVersionPath(`ids/wip/${SLUG}/v1/audio.wav`)).toBeNull();
    expect(parseVersionPath("ids/wip/x/audio.wav")).toBeNull();
  });
});

describe("parseMeta", () => {
  const legacy = { title: "T", uploadedAt: "2024-01-01T00:00:00Z", format: "wav", duration: 100 };
  it("liest Bestandstracks ohne versions als v1", () => {
    const meta = parseMeta(SLUG, legacy)!;
    expect(meta.versions).toHaveLength(1);
    expect(meta.current).toBe(1);
    expect(meta.listed).toBe(true);
    expect(meta.openLink).toBe(true);
    expect(meta.download).toBe(false);
    expect(meta.duration).toBe(100);
  });
  it("gibt null bei unbrauchbaren Daten", () => {
    expect(parseMeta(SLUG, null)).toBeNull();
    expect(parseMeta(SLUG, { title: "T" })).toBeNull();
    expect(parseMeta(SLUG, { ...legacy, format: "exe" })).toBeNull();
  });
  it("filtert ungültige Tokens und doppelte Versionen", () => {
    const meta = parseMeta(SLUG, {
      ...legacy,
      shares: [TOKEN, "kaputt"],
      versions: [
        { n: 1, format: "wav", uploadedAt: "a" },
        { n: 1, format: "mp3", uploadedAt: "b" },
        { n: 2, format: "mp3", uploadedAt: "c" },
      ],
      current: 9,
    })!;
    expect(meta.shares).toEqual([TOKEN]);
    expect(meta.versions.map((v) => v.n)).toEqual([1, 2]);
    expect(meta.current).toBe(2);
  });
});

describe("Versionen", () => {
  const base = parseMeta(SLUG, { title: "T", uploadedAt: "2024-01-01T00:00:00Z", format: "wav" })!;
  it("hängt eine Version an und macht sie aktuell", () => {
    const next = withVersion(base, { n: nextVersionNumber(base), format: "mp3", uploadedAt: "2024-02-01T00:00:00Z" });
    expect(next.versions.map((v) => v.n)).toEqual([1, 2]);
    expect(next.current).toBe(2);
    expect(next.format).toBe("mp3");
    expect(currentVersion(next).n).toBe(2);
  });
  it("wechselt die aktuelle Version und vergibt nie eine Nummer doppelt", () => {
    const two = withVersion(base, { n: 2, format: "mp3", uploadedAt: "x" });
    expect(withCurrent(two, 1)?.format).toBe("wav");
    expect(withCurrent(two, 7)).toBeNull();
    const deleted = withoutVersion(withCurrent(two, 1)!, 2)!;
    expect(deleted.versions).toHaveLength(1);
    expect(nextVersionNumber(deleted)).toBe(3);
  });
  it("löscht weder aktuelle noch letzte Version", () => {
    const two = withVersion(base, { n: 2, format: "mp3", uploadedAt: "x" });
    expect(withoutVersion(two, 2)).toBeNull();
    expect(withoutVersion(base, 1)).toBeNull();
  });
});

describe("Persönliche Links", () => {
  const share = (over: Partial<Share> = {}): Share => ({
    token: TOKEN, slug: SLUG, label: "L", createdAt: "2024-01-01T00:00:00Z", expiresAt: null, download: false, revoked: false, ...over,
  });
  it("shareStatus", () => {
    const now = Date.parse("2024-06-01T00:00:00Z");
    expect(shareStatus(share(), now)).toBe("aktiv");
    expect(shareStatus(share({ revoked: true }), now)).toBe("widerrufen");
    expect(shareStatus(share({ expiresAt: "2024-05-01T00:00:00Z" }), now)).toBe("abgelaufen");
    expect(shareStatus(share({ expiresAt: "2024-07-01T00:00:00Z" }), now)).toBe("aktiv");
  });
  it("parseShareInput", () => {
    const future = new Date(Date.now() + 86_400_000).toISOString();
    expect(parseShareInput({ label: " Freund ", expiresAt: future, download: true })).toEqual({ label: "Freund", expiresAt: future, download: true });
    expect(parseShareInput({ label: "x" })).toEqual({ label: "x", expiresAt: null, download: false });
    expect(parseShareInput({ label: "" })).toBeNull();
    expect(parseShareInput({ label: "x".repeat(61) })).toBeNull();
    expect(parseShareInput({ label: "x", expiresAt: "2000-01-01T00:00:00Z" })).toBeNull();
    expect(parseShareInput({ label: "x", expiresAt: "kein Datum" })).toBeNull();
    expect(parseShareInput({ label: "x", download: "ja" })).toBeNull();
  });
});

describe("ohneWip (Analytics-Filter)", () => {
  const event = (url: string) => ({ type: "pageview" as const, url });
  it("blockt Stash und persönliche Links", () => {
    expect(ohneWip(event("https://skpz.de/stash"))).toBeNull();
    expect(ohneWip(event("https://skpz.de/stash/wip/x"))).toBeNull();
    expect(ohneWip(event("https://skpz.de/s/abc"))).toBeNull();
  });
  it("lässt öffentliche Seiten durch", () => {
    expect(ohneWip(event("https://skpz.de/beats"))).not.toBeNull();
    expect(ohneWip(event("https://skpz.de/stashing"))).not.toBeNull();
  });
});
