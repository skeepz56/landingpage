import { describe, expect, it } from "vitest";
import { SESSION_MAX_AGE_S, clearedSessionCookie, originAllowed, readCookie, sessionCookie, signSession, verifySession } from "@/lib/owner-session";

const SECRET = "geheimes-passwort";
const T0 = 1_800_000_000_000;

describe("Sitzungs-Cookie", () => {
  it("signiert und prüft", () => {
    const value = signSession(SECRET, T0);
    expect(verifySession(SECRET, value, T0 + 1000)).toBe(true);
    expect(value).not.toContain(SECRET);
  });

  it("läuft nach 12 Stunden ab", () => {
    const value = signSession(SECRET, T0);
    expect(verifySession(SECRET, value, T0 + SESSION_MAX_AGE_S * 1000 - 1)).toBe(true);
    expect(verifySession(SECRET, value, T0 + SESSION_MAX_AGE_S * 1000 + 1)).toBe(false);
  });

  it("lehnt falsches Secret, veränderten Ablauf und Müll ab", () => {
    const value = signSession(SECRET, T0);
    expect(verifySession("anderes", value, T0)).toBe(false);
    const [, mac] = value.split(".");
    expect(verifySession(SECRET, `${T0 + 999_999_999}.${mac}`, T0)).toBe(false);
    expect(verifySession(SECRET, "abc", T0)).toBe(false);
    expect(verifySession(SECRET, "", T0)).toBe(false);
    expect(verifySession(SECRET, null, T0)).toBe(false);
    expect(verifySession("", value, T0)).toBe(false);
  });

  it("setzt die Cookie-Attribute", () => {
    const header = sessionCookie("x.y");
    for (const part of ["HttpOnly", "Secure", "SameSite=Strict", `Max-Age=${SESSION_MAX_AGE_S}`]) expect(header).toContain(part);
    expect(clearedSessionCookie()).toContain("Max-Age=0");
  });

  it("liest ein Cookie aus dem Header", () => {
    expect(readCookie("a=1; skpz_owner=abc.def; b=2", "skpz_owner")).toBe("abc.def");
    expect(readCookie("a=1", "skpz_owner")).toBeNull();
    expect(readCookie(null, "skpz_owner")).toBeNull();
  });
});

describe("Origin-Prüfung (CSRF)", () => {
  const h = (init: Record<string, string>) => new Headers(init);
  it("lässt lesende Anfragen durch", () => {
    expect(originAllowed("GET", h({}), "skpz.de")).toBe(true);
  });
  it("verlangt bei Schreibzugriffen den eigenen Host", () => {
    expect(originAllowed("POST", h({ origin: "https://skpz.de" }), "skpz.de")).toBe(true);
    expect(originAllowed("DELETE", h({ origin: "https://evil.example" }), "skpz.de")).toBe(false);
    expect(originAllowed("PUT", h({ origin: "kein-url" }), "skpz.de")).toBe(false);
    expect(originAllowed("POST", h({}), "skpz.de")).toBe(false);
  });
  it("nimmt ohne Origin Sec-Fetch-Site", () => {
    expect(originAllowed("POST", h({ "sec-fetch-site": "same-origin" }), "skpz.de")).toBe(true);
    expect(originAllowed("POST", h({ "sec-fetch-site": "cross-site" }), "skpz.de")).toBe(false);
  });
});
