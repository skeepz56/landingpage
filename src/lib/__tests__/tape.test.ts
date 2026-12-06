import { describe, expect, it } from "vitest";
import { TAPE_GREETING_MAX, TAPE_TITLE_MAX, TAPE_TRACKS_MAX, parseTape, parseTapeIndex, parseTapeInput, tapeGrants, tapeStatus } from "@/lib/tape-model";
import { ohneWip } from "@/components/analytics";
import { audioUrl, trackPath } from "@/components/player-provider";

const A = "123e4567-e89b-42d3-a456-426614174000";
const B = "223e4567-e89b-42d3-a456-426614174000";
const ID = "AAAAAAAAAAAAAAAAAAAAAA";
const NOW = Date.parse("2026-12-06T12:00:00Z");

describe("parseTapeInput", () => {
  const ok = { title: " Für Max ", greeting: " Hi ", slugs: [A, B], expiresAt: "2027-01-01T00:00:00Z" };

  it("nimmt gültige Angaben und trimmt", () => {
    expect(parseTapeInput(ok, NOW)).toEqual({ title: "Für Max", greeting: "Hi", slugs: [A, B], expiresAt: "2027-01-01T00:00:00.000Z" });
    expect(parseTapeInput({ title: "x", slugs: [A] }, NOW)).toEqual({ title: "x", greeting: "", slugs: [A], expiresAt: null });
    expect(parseTapeInput({ title: "x", slugs: [A], expiresAt: "" }, NOW)?.expiresAt).toBeNull();
  });

  it("prüft Titel und Begrüßung ohne stilles Kürzen", () => {
    expect(parseTapeInput({ ...ok, title: "  " }, NOW)).toBeNull();
    expect(parseTapeInput({ ...ok, title: "x".repeat(TAPE_TITLE_MAX + 1) }, NOW)).toBeNull();
    expect(parseTapeInput({ ...ok, title: "x".repeat(TAPE_TITLE_MAX) }, NOW)).not.toBeNull();
    expect(parseTapeInput({ ...ok, greeting: "x".repeat(TAPE_GREETING_MAX + 1) }, NOW)).toBeNull();
    expect(parseTapeInput({ ...ok, greeting: 5 }, NOW)).toBeNull();
  });

  it("prüft die Track-Liste", () => {
    expect(parseTapeInput({ ...ok, slugs: [] }, NOW)).toBeNull();
    expect(parseTapeInput({ ...ok, slugs: [A, A] }, NOW)).toBeNull();
    expect(parseTapeInput({ ...ok, slugs: ["kein-slug"] }, NOW)).toBeNull();
    expect(parseTapeInput({ ...ok, slugs: "x" }, NOW)).toBeNull();
    const many = Array.from({ length: TAPE_TRACKS_MAX + 1 }, (_, i) => `${String(i).padStart(8, "0")}-e89b-42d3-a456-426614174000`);
    expect(parseTapeInput({ ...ok, slugs: many }, NOW)).toBeNull();
    expect(parseTapeInput({ ...ok, slugs: many.slice(0, TAPE_TRACKS_MAX) }, NOW)).not.toBeNull();
  });

  it("verlangt ein Ablaufdatum in der Zukunft und kennt keine Fremdfelder", () => {
    expect(parseTapeInput({ ...ok, expiresAt: "2026-01-01T00:00:00Z" }, NOW)).toBeNull();
    expect(parseTapeInput({ ...ok, expiresAt: "morgen" }, NOW)).toBeNull();
    expect(parseTapeInput({ ...ok, expiresAt: 7 }, NOW)).toBeNull();
    expect(parseTapeInput({ ...ok, extra: 1 }, NOW)).toBeNull();
    expect(parseTapeInput(null, NOW)).toBeNull();
    expect(parseTapeInput([], NOW)).toBeNull();
  });
});

describe("Tape lesen, Status, Zugriff", () => {
  const stored = { title: "T", greeting: "g", slugs: [A, "müll", A, B], createdAt: "2026-12-01T00:00:00Z", expiresAt: null };

  it("liest nachsichtig", () => {
    expect(parseTape(ID, stored)).toEqual({ id: ID, title: "T", greeting: "g", slugs: [A, B], createdAt: "2026-12-01T00:00:00Z", expiresAt: null });
    expect(parseTape("kurz", stored)).toBeNull();
    expect(parseTape(ID, { title: 1 })).toBeNull();
    expect(parseTape(ID, null)).toBeNull();
  });

  it("Status und Zugriff nach Ablauf und Slug", () => {
    const tape = parseTape(ID, stored)!;
    expect(tapeStatus(tape, NOW)).toBe("aktiv");
    expect(tapeGrants(tape, A, NOW)).toBe(true);
    expect(tapeGrants(tape, "123e4567-e89b-42d3-a456-426614174999", NOW)).toBe(false);
    expect(tapeGrants(null, A, NOW)).toBe(false);
    const expired = { ...tape, expiresAt: "2026-12-06T11:59:59Z" };
    expect(tapeStatus(expired, NOW)).toBe("abgelaufen");
    expect(tapeGrants(expired, A, NOW)).toBe(false);
  });

  it("Index", () => {
    expect(parseTapeIndex({ ids: [ID, ID, "x"] })).toEqual([ID]);
    expect(parseTapeIndex(null)).toEqual([]);
  });
});

describe("Tape-Adressen", () => {
  it("Audio-Adresse trägt die Tape-Kennung, die Seite ist /t/", () => {
    expect(audioUrl(A, undefined, undefined, ID)).toBe(`/stash/wip/${A}/audio?t=${ID}`);
    expect(audioUrl(A)).toBe(`/stash/wip/${A}/audio`);
    expect(trackPath({ slug: A, tapeId: ID })).toBe(`/t/${ID}`);
  });
  it("Analytics ignoriert /t/", () => {
    expect(ohneWip({ type: "pageview", url: `https://skpz.de/t/${ID}` })).toBeNull();
  });
});
