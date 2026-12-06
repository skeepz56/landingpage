import { describe, expect, it } from "vitest";
import { ORPHAN_MIN_AGE_MS, beatImportStatus, countBy, findOrphans, playSummary, storageBytes, type KnownTrack, type TrackState } from "@/lib/dashboard";

const A = "123e4567-e89b-42d3-a456-426614174000";
const B = "223e4567-e89b-42d3-a456-426614174000";
const C = "323e4567-e89b-42d3-a456-426614174000";
const NOW = Date.parse("2026-12-06T12:00:00Z");
const OLD = new Date(NOW - 2 * ORPHAN_MIN_AGE_MS).toISOString();
const FRESH = new Date(NOW - 5 * 60 * 1000).toISOString();
const blob = (pathname: string, uploadedAt = OLD, size = 100) => ({ pathname, size, uploadedAt });
const known = (paths: string[], legacyV1 = false): KnownTrack => ({ paths: new Set(paths), legacyV1 });

describe("Dashboard-Zahlen", () => {
  it("Plays gesamt und Top 5", () => {
    const tracks = Array.from({ length: 7 }, (_, i) => ({ slug: `s${i}`, title: `T${i}` }));
    const stat = (plays: number) => ({ plays, p25: 0, p50: 0, p75: 0, p100: 0, last: null });
    const stats = { s0: stat(1), s1: stat(9), s2: stat(0), s3: stat(4), s4: stat(7), s5: stat(2), s6: stat(3) };
    const { total, top } = playSummary(tracks, stats);
    expect(total).toBe(26);
    expect(top.map((r) => r.title)).toEqual(["T1", "T4", "T3", "T6", "T5"]);
    expect(playSummary(tracks, {}).total).toBe(0);
    expect(playSummary(tracks, {}).top).toEqual([]);
  });

  it("Speicher summiert Versionen und Anhänge, fehlende Größen zählen 0", () => {
    expect(storageBytes([{ versions: [{ sizeBytes: 10 }, {}], files: [{ sizeBytes: 5 }] }, { versions: [{ sizeBytes: 1 }] }])).toBe(16);
  });

  it("zählt Status und bestimmt die Beat-Quelle", () => {
    expect(countBy(["aktiv", "aktiv", "abgelaufen"])).toEqual({ aktiv: 2, abgelaufen: 1 });
    expect(beatImportStatus(true, "2026-12-01T00:00:00Z")).toEqual({ source: "api", cacheSavedAt: "2026-12-01T00:00:00Z" });
    expect(beatImportStatus(false, "2026-12-01T00:00:00Z")).toEqual({ source: "rss", cacheSavedAt: null });
  });
});

describe("findOrphans", () => {
  const meta = (slug: string) => blob(`ids/wip/${slug}/meta.json`);

  it("Audio ohne meta.json ist verwaist, meta.json nie", () => {
    const blobs = [blob(`ids/wip/${A}/audio.wav`), blob(`ids/wip/${A}/v2/audio.mp3`), meta(B)];
    const tracks = new Map<string, TrackState>([[A, null], [B, known([])]]);
    expect(findOrphans(blobs, tracks, NOW).map((b) => b.pathname)).toEqual([`ids/wip/${A}/audio.wav`, `ids/wip/${A}/v2/audio.mp3`]);
  });

  it("Pfade, die in keiner Version und keinem Anhang vorkommen, sind verwaist", () => {
    const p1 = `ids/wip/${A}/audio.wav`;
    const p2 = `ids/wip/${A}/v2/audio.wav`;
    const file = `ids/wip/${A}/files/master.wav`;
    const blobs = [blob(p1), blob(p2), blob(file), blob(`ids/wip/${A}/v3/audio.wav`), blob(`ids/wip/${A}/files/alt.zip`), meta(A)];
    const tracks = new Map<string, TrackState>([[A, known([p1, p2, file])]]);
    expect(findOrphans(blobs, tracks, NOW).map((b) => b.pathname)).toEqual([`ids/wip/${A}/v3/audio.wav`, `ids/wip/${A}/files/alt.zip`]);
  });

  it("Bestands-v1 ohne Pfad: audio.<ext> im Ordner bleibt", () => {
    const blobs = [blob(`ids/wip/${A}/audio.wave`), blob(`ids/wip/${A}/v2/audio.wav`), blob(`ids/wip/${A}/files/x.wav`)];
    const tracks = new Map<string, TrackState>([[A, known([`ids/wip/${A}/v2/audio.wav`], true)]]);
    expect(findOrphans(blobs, tracks, NOW).map((b) => b.pathname)).toEqual([`ids/wip/${A}/files/x.wav`]);
  });

  it("frische Dateien (laufender Upload) bleiben unberührt", () => {
    const blobs = [blob(`ids/wip/${C}/audio.wav`, FRESH), blob(`ids/wip/${C}/audio.mp3`, OLD)];
    const tracks = new Map<string, TrackState>([[C, null]]);
    expect(findOrphans(blobs, tracks, NOW).map((b) => b.pathname)).toEqual([`ids/wip/${C}/audio.mp3`]);
  });

  it("unlesbare meta.json und fremde Ordner bleiben unberührt", () => {
    const blobs = [blob(`ids/wip/${A}/audio.wav`), blob("ids/wip/kein-slug/audio.wav"), blob("ids/shares/x.json"), blob("site/now.json")];
    const tracks = new Map<string, TrackState>([[A, "keep"]]);
    expect(findOrphans(blobs, tracks, NOW)).toEqual([]);
  });

  it("ein Slug ohne Eintrag in der Karte gilt als ohne meta.json", () => {
    expect(findOrphans([blob(`ids/wip/${B}/audio.wav`)], new Map(), NOW)).toHaveLength(1);
  });
});
