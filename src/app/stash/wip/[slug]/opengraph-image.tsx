import Generic from "@/app/opengraph-image";
import { readWipMeta } from "@/lib/ids-storage";
import { ogSize } from "@/lib/og";
import { trackOgImage } from "@/lib/track-og";
import { texte } from "@/content/texte";

export const alt = texte.stash.metaEinzel;
export const size = ogSize;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const meta = await readWipMeta(slug).catch(() => null);
  // Unbekannter Slug, gesperrter offener Link oder Speicherfehler: das allgemeine Bild.
  if (!meta || !meta.openLink) return Generic();
  return trackOgImage(meta);
}
