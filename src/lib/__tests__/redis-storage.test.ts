import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installFakeRedis } from "./fake-redis";

const blob = vi.hoisted(() => ({ get: vi.fn(), list: vi.fn(), put: vi.fn(), del: vi.fn(), head: vi.fn() }));
vi.mock("@vercel/blob", () => ({
  ...blob,
  BlobNotFoundError: class BlobNotFoundError extends Error {},
}));

import { readJson } from "@/lib/json-store";
import { listWip, readRawMeta, writeMeta, deleteWip, metaKey, WIP_INDEX_KEY, WIP_INDEX_READY_KEY } from "@/lib/ids-storage";

const SLUG = "123e4567-e89b-42d3-a456-426614174000";
const SLUG2 = "223e4567-e89b-42d3-a456-426614174000";

const blobFile = (value: unknown) => ({ statusCode: 200, stream: new Response(JSON.stringify(value)).body });
const meta = (title: string, uploadedAt: string) => ({ title, uploadedAt, format: "wav", download: false, listed: true });

let fake: ReturnType<typeof installFakeRedis>;
beforeEach(() => {
  Object.values(blob).forEach((f) => f.mockReset());
  vi.stubEnv("BLOB_READ_WRITE_TOKEN", "blob-test");
  fake = installFakeRedis();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("Lese-Rückfall", () => {
  it("Redis leer: liest Blob, befüllt Redis, danach kein Blob-Zugriff mehr", async () => {
    blob.get.mockResolvedValue(blobFile({ a: 1 }));
    expect(await readJson("k", "p.json")).toEqual({ a: 1 });
    expect(fake.strings.get("k")).toBe('{"a":1}');
    expect(await readJson("k", "p.json")).toEqual({ a: 1 });
    expect(blob.get).toHaveBeenCalledTimes(1);
  });

  it("Blob-Fehler (gesperrt) wird weitergeworfen und nichts gemerkt", async () => {
    blob.get.mockRejectedValue(new Error("Store gesperrt"));
    await expect(readJson("k", "p.json")).rejects.toThrow(/gesperrt/);
    expect(fake.strings.has("k")).toBe(false);
  });

  it("Echtes 404 wird als 'nicht vorhanden' gemerkt, kein zweiter Blob-Zugriff", async () => {
    blob.get.mockResolvedValue(null);
    expect(await readJson("k", "p.json")).toBeNull();
    expect(await readJson("k", "p.json")).toBeNull();
    expect(blob.get).toHaveBeenCalledTimes(1);
  });

  it("Redis-Fehler wird geworfen", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("x", { status: 500 })));
    await expect(readJson("k", "p.json")).rejects.toThrow();
    expect(blob.get).not.toHaveBeenCalled();
  });

  it("readRawMeta nutzt den Rückfall", async () => {
    blob.get.mockResolvedValue(blobFile(meta("Alt", "2026-12-05T10:00:00.000Z")));
    expect((await readRawMeta(SLUG))?.title).toBe("Alt");
    expect(fake.strings.has(metaKey(SLUG))).toBe(true);
  });
});

describe("listWip über den Index", () => {
  it("braucht im Normalbetrieb weder list() noch get()", async () => {
    fake.strings.set(WIP_INDEX_READY_KEY, "x");
    await writeMeta(SLUG, meta("Eins", "2026-12-05T10:00:00.000Z"));
    await writeMeta(SLUG2, meta("Zwei", "2026-12-06T10:00:00.000Z"));
    const list = await listWip();
    expect(list.map((m) => m.title)).toEqual(["Zwei", "Eins"]);
    expect(blob.list).not.toHaveBeenCalled();
    expect(blob.get).not.toHaveBeenCalled();
  });

  it("füllt den Index einmal per list() aus dem Blob-Bestand und setzt den Marker", async () => {
    blob.list.mockResolvedValue({ blobs: [{ pathname: `ids/wip/${SLUG}/meta.json` }, { pathname: `ids/wip/${SLUG}/audio.wav` }], hasMore: false });
    blob.get.mockResolvedValue(blobFile(meta("Alt", "2026-12-05T10:00:00.000Z")));
    expect((await listWip()).map((m) => m.title)).toEqual(["Alt"]);
    expect(fake.strings.has(WIP_INDEX_READY_KEY)).toBe(true);
    expect(fake.sets.get(WIP_INDEX_KEY)?.has(SLUG)).toBe(true);
    await listWip();
    expect(blob.list).toHaveBeenCalledTimes(1);
  });

  it("wirft, wenn Redis nicht erreichbar ist (statt leer)", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("x", { status: 503 })));
    await expect(listWip()).rejects.toThrow();
  });

  it("wirft, wenn der Blob-Store bei der Erstbefüllung gesperrt ist", async () => {
    blob.list.mockRejectedValue(new Error("gesperrt"));
    await expect(listWip()).rejects.toThrow(/gesperrt/);
  });

  it("gelöschter Track kommt nicht zurück, auch wenn die alte Blob-Meta noch da ist", async () => {
    fake.strings.set(WIP_INDEX_READY_KEY, "x");
    await writeMeta(SLUG, meta("Eins", "2026-12-05T10:00:00.000Z"));
    blob.list.mockResolvedValue({ blobs: [{ pathname: `ids/wip/${SLUG}/audio.wav` }], hasMore: false });
    expect(await deleteWip(SLUG)).toBe("deleted");
    expect(blob.del).toHaveBeenCalledWith([`ids/wip/${SLUG}/audio.wav`], expect.anything());
    expect(await listWip()).toEqual([]);
    blob.get.mockResolvedValue(blobFile(meta("Eins", "2026-12-05T10:00:00.000Z")));
    expect(await readRawMeta(SLUG)).toBeNull();
  });
});
