import { ImageResponse } from "next/og";
import Generic from "@/app/opengraph-image";
import { getBeats } from "@/lib/youtube";
import { beatName } from "@/lib/beat-text";
import { fetchImageDataUrl, ogBackground, ogGlow, ogSize } from "@/lib/og";
import { texte } from "@/content/texte";

export const alt = "Beat von skeepz";
export const size = ogSize;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const beat = (await getBeats().catch(() => [])).find((b) => b.slug === slug);
  if (!beat) return Generic();

  const { name } = beatName(beat);
  const text = name.toUpperCase();
  const fontSize = text.length > 22 ? 64 : text.length > 12 ? 88 : 116;
  // hqdefault hat schwarze Balken oben und unten; objectFit schneidet sie auf 16:9 weg. Cover bleibt unverfärbt.
  const cover = await fetchImageDataUrl(`https://i.ytimg.com/vi/${beat.youtubeId}/hqdefault.jpg`);

  return new ImageResponse(
    (
      <div style={{ display: "flex", alignItems: "center", gap: 48, width: "100%", height: "100%", padding: "0 72px", background: ogBackground, color: "#f6f3ff" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: 28, width: 470 }}>
          <div style={{ display: "flex", fontSize: 36, color: "#b0aac2" }}>SKEEPZ</div>
          <div style={{ display: "flex", maxHeight: fontSize * 3.4, overflow: "hidden", fontSize, lineHeight: 1.1, color: "#0e0c10", textShadow: ogGlow, WebkitTextStroke: "2px #bff6ff" }}>
            {text}
          </div>
          <div style={{ display: "flex" }}>
            <div style={{ display: "flex", transform: "rotate(-4deg)", padding: "6px 20px", background: "#d2ff5a", color: "#0b0910", fontSize: 34, letterSpacing: 4 }}>
              {texte.og.beat}
            </div>
          </div>
        </div>
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} width={560} height={315} alt="" style={{ objectFit: "cover", border: "4px solid #d2ff5a", borderRadius: 8 }} />
        ) : (
          <div style={{ display: "flex", width: 560, height: 315, border: "4px solid #4a4460", borderRadius: 8, background: "#17141b" }} />
        )}
      </div>
    ),
    size,
  );
}
