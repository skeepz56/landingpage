/**
 * Dünne Hülle um die Upstash-Redis-REST-API (kein SDK, nur fetch). Server-only.
 *
 * Anders als der Hörzähler (stats.ts) WIRFT diese Hülle bei fehlenden Zugangsdaten, Fehlern und Zeitüberschreitung:
 * Metadaten dürfen nie still als "leer" erscheinen, der Aufrufer zeigt "Nicht erreichbar".
 */
const TIMEOUT_MS = 3000;

export type KvCommand = (string | number)[];

function creds(): { url: string; token: string } | null {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/+$/, ""), token } : null;
}

export const kvConfigured = () => creds() !== null;

/** Führt Kommandos in einer Anfrage aus und liefert je Kommando das Ergebnis. Wirft bei jedem Fehler. */
export async function kvPipeline(commands: KvCommand[]): Promise<unknown[]> {
  const c = creds();
  if (!c) throw new Error("Redis nicht konfiguriert (KV_REST_API_URL / KV_REST_API_TOKEN fehlen)");
  if (!commands.length) return [];
  const res = await fetch(`${c.url}/pipeline`, {
    method: "POST",
    headers: { authorization: `Bearer ${c.token}`, "content-type": "application/json" },
    body: JSON.stringify(commands),
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Redis ${res.status}`);
  const rows = (await res.json()) as { result?: unknown; error?: string }[];
  if (!Array.isArray(rows) || rows.length !== commands.length) throw new Error("Redis: unerwartete Antwort");
  const failed = rows.find((r) => r.error);
  if (failed) throw new Error(`Redis-Fehler: ${failed.error}`);
  return rows.map((r) => r.result);
}

async function one(command: KvCommand): Promise<unknown> {
  return (await kvPipeline([command]))[0];
}

/** null, wenn der Schlüssel fehlt. */
export async function kvGet(key: string): Promise<string | null> {
  const v = await one(["GET", key]);
  return typeof v === "string" ? v : null;
}

/** nx: nur setzen, wenn es den Schlüssel noch nicht gibt. ex: Ablauf in Sekunden. true, wenn geschrieben wurde. */
export async function kvSet(key: string, value: string, opts: { nx?: boolean; ex?: number } = {}): Promise<boolean> {
  const cmd: KvCommand = ["SET", key, value];
  if (opts.ex) cmd.push("EX", opts.ex);
  if (opts.nx) cmd.push("NX");
  return (await one(cmd)) === "OK";
}

export async function kvDel(...keys: string[]): Promise<void> {
  if (keys.length) await one(["DEL", ...keys]);
}

export async function kvSadd(key: string, ...members: string[]): Promise<void> {
  if (members.length) await one(["SADD", key, ...members]);
}

export async function kvSrem(key: string, ...members: string[]): Promise<void> {
  if (members.length) await one(["SREM", key, ...members]);
}

export async function kvSmembers(key: string): Promise<string[]> {
  const v = await one(["SMEMBERS", key]);
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}

/** Werte in der Reihenfolge der Schlüssel; null für fehlende. */
export async function kvMget(keys: string[]): Promise<(string | null)[]> {
  if (!keys.length) return [];
  const v = await one(["MGET", ...keys]);
  if (!Array.isArray(v) || v.length !== keys.length) throw new Error("Redis: unerwartete Antwort");
  return v.map((x) => (typeof x === "string" ? x : null));
}
