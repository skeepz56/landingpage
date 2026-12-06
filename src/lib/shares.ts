import { cache } from "react";
import { randomBytes } from "node:crypto";
import { del, get, put } from "@vercel/blob";
import { LABEL_MAX, SHARE_PREFIX, isSlug, isToken } from "@/lib/wip-format";
import { readRawMeta, readWipMeta, writeMeta } from "@/lib/ids-storage";

/**
 * Persönliche Links: ids/shares/<token>.json im privaten Blob-Store.
 * Index je Track: Feld `shares: string[]` in der meta.json des Tracks (kein list() nötig).
 * Server-only. Tokens nie loggen.
 */
export interface Share {
  token: string;
  slug: string;
  label: string;
  createdAt: string;
  /** ISO-Zeitpunkt oder null = läuft nie ab */
  expiresAt: string | null;
  download: boolean;
  revoked: boolean;
}

export type ShareStatus = "aktiv" | "abgelaufen" | "widerrufen";

export const shareStatus = (s: Share, now = Date.now()): ShareStatus =>
  s.revoked ? "widerrufen" : s.expiresAt && Date.parse(s.expiresAt) <= now ? "abgelaufen" : "aktiv";

const blobToken = () => process.env.BLOB_READ_WRITE_TOKEN;
const sharePath = (token: string) => `${SHARE_PREFIX}/${token}.json`;

function parseShare(token: string, value: unknown): Share | null {
  if (!value || typeof value !== "object") return null;
  const s = value as Record<string, unknown>;
  if (!isSlug(s.slug) || typeof s.label !== "string" || typeof s.createdAt !== "string") return null;
  if (s.expiresAt !== null && typeof s.expiresAt !== "string") return null;
  return {
    token,
    slug: s.slug,
    label: s.label,
    createdAt: s.createdAt,
    expiresAt: s.expiresAt,
    download: s.download === true,
    revoked: s.revoked === true,
  };
}

/** Pro Anfrage nur einmal lesen. null, wenn es den Link nicht gibt. */
export const readShare = cache(async (token: string): Promise<Share | null> => {
  if (!isToken(token) || !blobToken()) return null;
  const res = await get(sharePath(token), { access: "private", token: blobToken(), useCache: false });
  if (!res || res.statusCode !== 200) return null;
  try {
    return parseShare(token, JSON.parse(await new Response(res.stream).text()));
  } catch {
    return null;
  }
});

/** Der Link, wenn er existiert, nicht widerrufen und nicht abgelaufen ist (optional: für genau diesen Track). */
export async function validShareFor(token: string, slug?: string): Promise<Share | null> {
  const share = await readShare(token).catch(() => null);
  if (!share || shareStatus(share) !== "aktiv") return null;
  return slug === undefined || share.slug === slug ? share : null;
}

async function writeShare(share: Share): Promise<void> {
  const { token, ...rest } = share;
  await put(sharePath(token), JSON.stringify(rest), {
    access: "private",
    contentType: "application/json",
    token: blobToken(),
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 60,
  });
}

/** Alle Links eines Tracks, neueste zuerst. */
export async function listShares(slug: string): Promise<Share[]> {
  const meta = await readWipMeta(slug);
  if (!meta) return [];
  const shares = await Promise.all(meta.shares.map((t) => readShare(t).catch(() => null)));
  return shares.filter((s): s is Share => !!s).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** null, wenn es den Track nicht gibt. */
export async function createShare(
  slug: string,
  input: { label: string; expiresAt: string | null; download: boolean },
): Promise<Share | null> {
  const raw = await readRawMeta(slug);
  const meta = await readWipMeta(slug);
  if (!raw || !meta) return null;
  const share: Share = {
    token: randomBytes(16).toString("base64url"),
    slug,
    ...input,
    createdAt: new Date().toISOString(),
    revoked: false,
  };
  // Erst der Link, dann der Index: bricht es ab, bleibt höchstens eine unauffindbare Datei.
  await writeShare(share);
  await writeMeta(slug, { ...raw, shares: [...meta.shares, share.token] });
  return share;
}

/** Widerruf (oder Wiederaktivierung) ohne Löschen. null, wenn es den Link nicht gibt. */
export async function setShareRevoked(token: string, revoked: boolean): Promise<Share | null> {
  const share = await readShare(token);
  if (!share) return null;
  const next = { ...share, revoked };
  await writeShare(next);
  return next;
}

/** Löscht Link und Indexeintrag. false, wenn es den Link nicht gab. */
export async function deleteShare(token: string): Promise<boolean> {
  const share = await readShare(token);
  if (!share) return false;
  const raw = await readRawMeta(share.slug);
  const meta = await readWipMeta(share.slug);
  if (raw && meta) await writeMeta(share.slug, { ...raw, shares: meta.shares.filter((t) => t !== token) });
  await del(sharePath(token), { token: blobToken() });
  return true;
}

/** Eingaben für POST /api/ids/tracks/<id>/shares; null bei Fehler (kein stilles Kürzen). */
export function parseShareInput(value: unknown): { label: string; expiresAt: string | null; download: boolean } | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  const label = typeof v.label === "string" ? v.label.trim() : "";
  if (!label || label.length > LABEL_MAX) return null;
  let expiresAt: string | null = null;
  if (v.expiresAt !== undefined && v.expiresAt !== null && v.expiresAt !== "") {
    if (typeof v.expiresAt !== "string") return null;
    const time = Date.parse(v.expiresAt);
    if (!Number.isFinite(time) || time <= Date.now()) return null;
    expiresAt = new Date(time).toISOString();
  }
  if (v.download !== undefined && typeof v.download !== "boolean") return null;
  return { label, expiresAt, download: v.download === true };
}
