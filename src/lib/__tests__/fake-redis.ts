import { vi } from "vitest";

/** Kleines In-Memory-Redis hinter gemocktem fetch (Upstash-REST-Pipeline). Nur die Kommandos, die kv.ts nutzt. */
export function installFakeRedis() {
  const strings = new Map<string, string>();
  const sets = new Map<string, Set<string>>();
  const calls: string[][] = [];
  const fetchMock = vi.fn(async (_url: string, init: { body: string }) => {
    const commands = JSON.parse(init.body) as (string | number)[][];
    const rows = commands.map((c) => {
      const [name, key, ...rest] = c.map(String);
      calls.push([name, key, ...rest]);
      switch (name) {
        case "GET":
          return { result: strings.get(key) ?? null };
        case "SET": {
          if (rest.includes("NX") && strings.has(key)) return { result: null };
          strings.set(key, rest[0]);
          return { result: "OK" };
        }
        case "DEL":
          strings.delete(key);
          return { result: 1 };
        case "MGET":
          return { result: [key, ...rest].map((k) => strings.get(k) ?? null) };
        case "SADD":
          sets.set(key, new Set([...(sets.get(key) ?? []), ...rest]));
          return { result: rest.length };
        case "SREM":
          for (const m of rest) sets.get(key)?.delete(m);
          return { result: rest.length };
        case "SMEMBERS":
          return { result: [...(sets.get(key) ?? [])] };
        default:
          return { error: `unbekannt: ${name}` };
      }
    });
    return new Response(JSON.stringify(rows), { status: 200 });
  });
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("KV_REST_API_URL", "https://redis.test");
  vi.stubEnv("KV_REST_API_TOKEN", "test-token");
  return { strings, sets, calls, fetchMock };
}
