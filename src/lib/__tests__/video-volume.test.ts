import { describe, expect, it } from "vitest";
import { differs, fromPercent, toPercent } from "@/lib/video-volume";

describe("video-volume", () => {
  it("rechnet zwischen Lautstärke und Prozent um und begrenzt", () => {
    expect(toPercent(0.85)).toBe(85);
    expect(toPercent(1.4)).toBe(100);
    expect(toPercent(-1)).toBe(0);
    expect(fromPercent(50)).toBe(0.5);
    expect(fromPercent(150)).toBe(1);
  });

  it("erkennt Echos mit Toleranz 1", () => {
    expect(differs(85, 85)).toBe(false);
    expect(differs(86, 85)).toBe(false);
    expect(differs(88, 85)).toBe(true);
    expect(differs(50, undefined)).toBe(true);
  });
});
