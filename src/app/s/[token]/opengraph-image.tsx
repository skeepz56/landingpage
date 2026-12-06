import Generic from "@/app/opengraph-image";
import { connection } from "next/server";
import { readWipMeta } from "@/lib/ids-storage";
import { ogSize } from "@/lib/og";
import { validShareFor } from "@/lib/shares";
import { trackOgImage } from "@/lib/track-og";
import { texte } from "@/content/texte";

export const alt = texte.link.meta;
export const size = ogSize;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  await connection();
  const share = await validShareFor(token);
  const meta = share ? await readWipMeta(share.slug).catch(() => null) : null;
  // Ungültiger Link oder Speicherfehler: das allgemeine Bild, ohne Titel.
  return meta ? trackOgImage(meta) : Generic();
}
