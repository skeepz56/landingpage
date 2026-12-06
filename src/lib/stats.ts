import { createHash } from "node:crypto";
import type { ListenMark, Stat } from "@/lib/stats-marks";

/**
 * Anonymer Hörzähler über die Upstash-Redis-REST-API (kein SDK, nur fetch).
 * Server-only. Ohne Zugangsdaten sind alle Funktionen No-ops bzw. liefern null.
 *
 * Schlüssel: stats:<slug>, stats:share:<token> und stats:tape:<id> als Hash mit plays, p25, p50, p75, p100, last (ISO).
 * Rate-Limit: rl:<Hash aus IP+Tagessalz>:<Minute> (IP selbst wird nie gespeichert).
 */

const FIELDS: Record<ListenMark, string> = { start: "plays", "25": "p25", "50": "p50", "75": "p75", "100": "p100" };
const RATE_LIMIT = 30;

function creds(): { url: string; token: string } | null {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/+$/, ""), token } : null;
}

export const statsEnabled = () => creds() !== null;

type Command = (string | number)[];

/** Ergebnisse je Kommando; null bei fehlenden Zugangsdaten, Fehler oder Zeitüberschreitung. */
async function pipeline(commands: Command[]): Promise<unknown[] | null> {
  const c = creds();
  if (!c || !commands.length) return null;
  try {
    const res = await fetch(`${c.url}/pipeline`, {
      method: "POST",
      headers: { authorization: `Bearer ${c.token}`, "content-type": "application/json" },
      body: JSON.stringify(commands),
      cache: "no-store",
      signal: AbortSignal.timeout(2000),
    });
    if (!res.ok) throw new Error(`Redis ${res.status}`);
    const rows = (await res.json()) as { result?: unknown; error?: string }[];
    if (rows.some((r) => r.error)) throw new Error("Redis-Fehler");
    return rows.map((r) => r.result);
  } catch (error) {
    console.error("Hörzähler nicht erreichbar", error instanceof Error ? error.message : "Fehler");
    return null;
  }
}

/** Kennung pro Tag und Besucher; ändert sich täglich, ist nicht umkehrbar und wird nur für das Rate-Limit genutzt. */
function visitorKey(ip: string, now: Date): string {
  const secret = process.env.VERFIZIERUNG ?? process.env.IDS_UPLOAD_TOKEN ?? "skpz-listen";
  const day = now.toISOString().slice(0, 10);
  return createHash("sha256").update(`${day}|${secret}|${ip}`).digest("hex").slice(0, 32);
}

/** true, wenn die Anfrage durch darf. Ohne Redis immer true (es wird dann auch nichts gezählt). */
export async function allowListen(ip: string): Promise<boolean> {
  const now = new Date();
  const key = `rl:${visitorKey(ip, now)}:${Math.floor(now.getTime() / 60000)}`;
  const res = await pipeline([["INCR", key], ["EXPIRE", key, 120]]);
  return !res || typeof res[0] !== "number" || res[0] <= RATE_LIMIT;
}

/** Zählt ein Ereignis für den Track und, falls vorhanden, für den persönlichen Link bzw. den Tape. */
export async function recordListen(slug: string, mark: ListenMark, shareToken?: string, tapeId?: string): Promise<void> {
  const now = new Date().toISOString();
  const keys = [`stats:${slug}`, ...(shareToken ? [`stats:share:${shareToken}`] : []), ...(tapeId ? [`stats:tape:${tapeId}`] : [])];
  await pipeline(keys.flatMap((key): Command[] => [["HINCRBY", key, FIELDS[mark], 1], ["HSET", key, "last", now]]));
}

function toStat(value: unknown): Stat {
  const map: Record<string, string> = {};
  if (Array.isArray(value)) for (let i = 0; i + 1 < value.length; i += 2) map[String(value[i])] = String(value[i + 1]);
  else if (value && typeof value === "object") Object.assign(map, value);
  const n = (field: string) => Math.max(0, Number(map[field]) || 0);
  return { plays: n("plays"), p25: n("p25"), p50: n("p50"), p75: n("p75"), p100: n("p100"), last: map.last ?? null };
}

/** Zahlen für Besitzer-Anzeige; null, wenn der Hörzähler nicht verbunden oder nicht erreichbar ist. */
export async function readStats(
  slugs: string[],
  tokens: string[],
  tapeIds: string[] = [],
): Promise<{ tracks: Record<string, Stat>; shares: Record<string, Stat>; tapes: Record<string, Stat> } | null> {
  const res = await pipeline([
    ...slugs.map((s) => ["HGETALL", `stats:${s}`]),
    ...tokens.map((t) => ["HGETALL", `stats:share:${t}`]),
    ...tapeIds.map((t) => ["HGETALL", `stats:tape:${t}`]),
  ]);
  if (!res) return null;
  return {
    tracks: Object.fromEntries(slugs.map((s, i) => [s, toStat(res[i])])),
    shares: Object.fromEntries(tokens.map((t, i) => [t, toStat(res[slugs.length + i])])),
    tapes: Object.fromEntries(tapeIds.map((t, i) => [t, toStat(res[slugs.length + tokens.length + i])])),
  };
}
