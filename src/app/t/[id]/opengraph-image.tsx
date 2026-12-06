import Generic from "@/app/opengraph-image";
import { connection } from "next/server";
import { readWipMeta } from "@/lib/ids-storage";
import { ogSize } from "@/lib/og";
import { tapeOgImage } from "@/lib/tape-og";
import { validTapeFor } from "@/lib/tapes";
import { texte } from "@/content/texte";

export const alt = texte.tape.meta;
export const size = ogSize;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await connection();
  const tape = await validTapeFor(id).catch(() => null);
  if (!tape) return Generic(); // ungültig oder Speicherfehler: allgemeines Bild ohne Titel
  const metas = await Promise.all(tape.slugs.map((slug) => readWipMeta(slug).catch(() => null)));
  return tapeOgImage(tape.title, metas.flatMap((m) => (m ? [m.title] : [])));
}
