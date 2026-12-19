import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installFakeRedis } from "./fake-redis";

const blob = vi.hoisted(() => ({ get: vi.fn(), list: vi.fn(), put: vi.fn(), del: vi.fn(), head: vi.fn() }));
vi.mock("@vercel/blob", () => ({ ...blob, BlobNotFoundError: class BlobNotFoundError extends Error {} }));

import { migrateAll } from "@/lib/migrate";
import { metaKey, WIP_INDEX_KEY, WIP_INDEX_READY_KEY } from "@/lib/ids-storage";

const SLUG = "123e4567-e89b-42d3-a456-426614174000";
const files: Record<string, unknown> = {
  [`ids/wip/${SLUG}/meta.json`]: { title: "Alt", uploadedAt: "2026-12-05T10:00:00.000Z", format: "wav", download: false, listed: true },
  "site/now.json": { text: "x", updatedAt: "2026-12-05T10:00:00.000Z" },
};

let fake: ReturnType<typeof installFakeRedis>;
beforeEach(() => {
  Object.values(blob).forEach((f) => f.mockReset());
  vi.stubEnv("BLOB_READ_WRITE_TOKEN", "blob-test");
  fake = installFakeRedis();
  blob.list.mockImplementation(async ({ prefix }: { prefix: string }) => ({
    blobs: prefix === "ids/wip/" ? [{ pathname: `ids/wip/${SLUG}/meta.json` }, { pathname: `ids/wip/${SLUG}/audio.wav` }] : [],
    hasMore: false,
  }));
  blob.get.mockImplementation(async (path: string) =>
    path in files ? { statusCode: 200, stream: new Response(JSON.stringify(files[path])).body } : null,
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("migrateAll", () => {
  it("übernimmt Meta samt v1-Audiopfad, füllt Index und Marker, ist wiederholbar", async () => {
    const first = await migrateAll();
    expect(first.tracks).toMatchObject({ copied: 1, pathsFilled: 1 });
    expect(first.site.copied).toBe(1);
    const stored = JSON.parse(fake.strings.get(metaKey(SLUG))!);
    expect(stored.versions[0].path).toBe(`ids/wip/${SLUG}/audio.wav`);
    expect(fake.sets.get(WIP_INDEX_KEY)?.has(SLUG)).toBe(true);
    expect(fake.strings.has(WIP_INDEX_READY_KEY)).toBe(true);

    // Neuere Redis-Daten bleiben bei einem zweiten Lauf unangetastet.
    fake.strings.set(metaKey(SLUG), JSON.stringify({ ...stored, title: "Neuer" }));
    const second = await migrateAll();
    expect(second.tracks.kept).toBe(1);
    expect(JSON.parse(fake.strings.get(metaKey(SLUG))!).title).toBe("Neuer");
  });

  it("stellt gelöschte Tracks (Grabstein) nicht wieder her", async () => {
    fake.strings.set(metaKey(SLUG), "gone");
    await migrateAll();
    expect(fake.strings.get(metaKey(SLUG))).toBe("gone");
    expect(fake.sets.get(WIP_INDEX_KEY)?.has(SLUG) ?? false).toBe(false);
  });
});
