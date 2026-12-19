import { cache } from "react";
import { randomBytes } from "node:crypto";
import { isToken } from "@/lib/wip-format";
import { kvConfigured } from "@/lib/kv";
import { readJson, removeJson, writeJson } from "@/lib/json-store";
import {
  TAPE_INDEX_PATH,
  parseTape,
  parseTapeIndex,
  tapeGrants,
  tapePath,
  tapeStatus,
  type Tape,
  type TapeInput,
} from "@/lib/tape-model";

/** Server-only. Tapes in Redis (`tape:<id>`, Index `tape:index`; früher Blob ids/tapes/…, Lazy-Migration beim Lesen). Kennungen nie loggen. */
const tapeKey = (id: string) => `tape:${id}`;
const INDEX_KEY = "tape:index";

/** Pro Anfrage nur einmal lesen. null, wenn es den Tape nicht gibt. */
export const readTape = cache(async (id: string): Promise<Tape | null> => {
  if (!isToken(id) || !kvConfigured()) return null;
  return parseTape(id, await readJson(tapeKey(id), tapePath(id), { negativeTtl: 86400 }));
});

/** Der Tape, wenn er existiert, nicht abgelaufen ist und (optional) diesen Track enthält. */
export async function validTapeFor(id: string, slug?: string): Promise<Tape | null> {
  const tape = await readTape(id).catch(() => null);
  if (!tape) return null;
  if (slug === undefined) return tapeStatus(tape) === "aktiv" ? tape : null;
  return tapeGrants(tape, slug) ? tape : null;
}

async function readIndex(): Promise<string[]> {
  return parseTapeIndex(await readJson(INDEX_KEY, TAPE_INDEX_PATH));
}

/** Alle Tapes, neueste zuerst (eine Index-Datei plus je Tape eine Datei). */
export async function listTapes(): Promise<Tape[]> {
  const tapes = await Promise.all((await readIndex()).map((id) => readTape(id).catch(() => null)));
  return tapes.filter((t): t is Tape => !!t).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createTape(input: TapeInput): Promise<Tape> {
  const tape: Tape = { id: randomBytes(16).toString("base64url"), ...input, createdAt: new Date().toISOString() };
  const { id, ...rest } = tape;
  // Erst die Datei, dann der Index: bricht es ab, bleibt höchstens eine unauffindbare Datei.
  await writeJson(tapeKey(id), rest);
  await writeJson(INDEX_KEY, { ids: [...(await readIndex()), id] });
  return tape;
}

/** null, wenn es den Tape nicht gibt. Erstellungsdatum bleibt. */
export async function updateTape(id: string, input: TapeInput): Promise<Tape | null> {
  const current = await readTape(id);
  if (!current) return null;
  const next: Tape = { ...current, ...input };
  const { id: _id, ...rest } = next;
  void _id;
  await writeJson(tapeKey(id), rest);
  return next;
}

/** false, wenn es den Tape nicht gab. */
export async function deleteTape(id: string): Promise<boolean> {
  const current = await readTape(id);
  if (!current) return false;
  await writeJson(INDEX_KEY, { ids: (await readIndex()).filter((x) => x !== id) });
  await removeJson(tapeKey(id));
  return true;
}
