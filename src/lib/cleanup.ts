import { del, list } from "@vercel/blob";
import { WIP_PREFIX } from "@/lib/wip-format";
import { readWipMeta } from "@/lib/ids-storage";
import { findOrphans, type BlobInfo, type TrackState } from "@/lib/dashboard";

/** Server-only. list() nur auf Knopfdruck (Advanced Operation), Löschen nur nach bestätigtem zweitem Aufruf. */
const token = () => process.env.BLOB_READ_WRITE_TOKEN;

export async function scanOrphans(): Promise<BlobInfo[]> {
  if (!token()) throw new Error("BLOB_READ_WRITE_TOKEN fehlt");
  const blobs: BlobInfo[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: `${WIP_PREFIX}/`, token: token(), cursor });
    blobs.push(...page.blobs.map((b) => ({ pathname: b.pathname, size: b.size, uploadedAt: b.uploadedAt })));
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);

  const withMeta = new Set<string>();
  for (const b of blobs) {
    const m = b.pathname.match(/^ids\/wip\/([^/]+)\/meta\.json$/);
    if (m) withMeta.add(m[1]);
  }
  const states = new Map<string, TrackState>();
  await Promise.all(
    [...withMeta].map(async (slug) => {
      const meta = await readWipMeta(slug).catch(() => null);
      if (!meta) return void states.set(slug, "keep");
      states.set(slug, {
        paths: new Set([...meta.versions.flatMap((v) => (v.path ? [v.path] : [])), ...meta.files.map((f) => f.path)]),
        legacyV1: meta.versions.some((v) => !v.path),
      });
    }),
  );
  return findOrphans(blobs, states);
}

export async function deleteBlobs(paths: string[]): Promise<void> {
  for (let i = 0; i < paths.length; i += 100) await del(paths.slice(i, i + 100), { token: token() });
}
