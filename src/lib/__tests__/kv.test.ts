import { afterEach, describe, expect, it, vi } from "vitest";
import { kvGet, kvMget, kvPipeline, kvSet, kvSmembers } from "@/lib/kv";
import { installFakeRedis } from "./fake-redis";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("kv", () => {
  it("wirft ohne Zugangsdaten", async () => {
    vi.stubEnv("KV_REST_API_URL", "");
    vi.stubEnv("KV_REST_API_TOKEN", "");
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
    await expect(kvGet("a")).rejects.toThrow(/nicht konfiguriert/);
  });

  it("wirft bei HTTP-Fehler", async () => {
    vi.stubEnv("KV_REST_API_URL", "https://redis.test");
    vi.stubEnv("KV_REST_API_TOKEN", "t");
    vi.stubGlobal("fetch", vi.fn(async () => new Response("kaputt", { status: 503 })));
    await expect(kvGet("a")).rejects.toThrow(/503/);
  });

  it("wirft bei Redis-Fehlerzeile", async () => {
    vi.stubEnv("KV_REST_API_URL", "https://redis.test");
    vi.stubEnv("KV_REST_API_TOKEN", "t");
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify([{ error: "WRONGTYPE" }]), { status: 200 })));
    await expect(kvGet("a")).rejects.toThrow(/WRONGTYPE/);
  });

  it("wirft bei Netzfehler und Zeitüberschreitung", async () => {
    vi.stubEnv("KV_REST_API_URL", "https://redis.test");
    vi.stubEnv("KV_REST_API_TOKEN", "t");
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("fetch failed"); }));
    await expect(kvPipeline([["GET", "a"]])).rejects.toThrow();
    vi.stubGlobal("fetch", vi.fn(async () => { throw new DOMException("timeout", "TimeoutError"); }));
    await expect(kvGet("a")).rejects.toThrow();
  });

  it("liest und schreibt (get, set nx, mget, smembers)", async () => {
    const fake = installFakeRedis();
    expect(await kvGet("a")).toBeNull();
    expect(await kvSet("a", "1", { nx: true })).toBe(true);
    expect(await kvSet("a", "2", { nx: true })).toBe(false);
    expect(await kvMget(["a", "b"])).toEqual(["1", null]);
    fake.sets.set("s", new Set(["x", "y"]));
    expect((await kvSmembers("s")).sort()).toEqual(["x", "y"]);
  });
});
