import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Sitzungs-Cookie des Besitzers. Wert: `<Ablauf in ms>.<HMAC>`; der Schlüssel wird aus dem Owner-Secret abgeleitet
 * (HMAC(secret, "owner-session")), das Passwort selbst steckt nie im Cookie. Reine Funktionen, damit sie sich testen lassen.
 */
export const SESSION_COOKIE = "skpz_owner";
export const SESSION_PATH = "/api/ids";
export const SESSION_MAX_AGE_S = 12 * 60 * 60;

const sessionKey = (secret: string) => createHmac("sha256", secret).update("owner-session").digest();
const mac = (secret: string, expires: string) => createHmac("sha256", sessionKey(secret)).update(expires).digest("base64url");

export function signSession(secret: string, now = Date.now()): string {
  const expires = String(now + SESSION_MAX_AGE_S * 1000);
  return `${expires}.${mac(secret, expires)}`;
}

/** true nur bei unverfälschtem, noch nicht abgelaufenem Wert. */
export function verifySession(secret: string, value: string | null | undefined, now = Date.now()): boolean {
  if (!secret || !value) return false;
  const m = value.match(/^(\d{1,15})\.([A-Za-z0-9_-]{43})$/);
  if (!m) return false;
  const expected = Buffer.from(mac(secret, m[1]));
  const given = Buffer.from(m[2]);
  return expected.length === given.length && timingSafeEqual(expected, given) && Number(m[1]) > now;
}

export function readCookie(header: string | null, name: string): string | null {
  for (const part of (header ?? "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}

export const sessionCookie = (value: string) =>
  `${SESSION_COOKIE}=${value}; Path=${SESSION_PATH}; Max-Age=${SESSION_MAX_AGE_S}; HttpOnly; Secure; SameSite=Strict`;

export const clearedSessionCookie = () => `${SESSION_COOKIE}=; Path=${SESSION_PATH}; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;

const SAFE_METHODS = ["GET", "HEAD", "OPTIONS"];

/**
 * CSRF-Schutz für Cookie-Anmeldung: schreibende Anfragen müssen vom eigenen Host kommen (Origin-Header).
 * Fehlt Origin (ältere Browser), genügt `Sec-Fetch-Site: same-origin`.
 */
export function originAllowed(method: string, headers: Headers, host: string | null): boolean {
  if (SAFE_METHODS.includes(method.toUpperCase())) return true;
  const origin = headers.get("origin");
  if (origin) {
    try {
      return !!host && new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  return headers.get("sec-fetch-site") === "same-origin";
}
