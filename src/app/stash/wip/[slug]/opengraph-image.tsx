import { ImageResponse } from "next/og";
import Generic from "@/app/opengraph-image";
import { readWipMeta } from "@/lib/ids-storage";
import { ogBackground, ogGlow, ogSize } from "@/lib/og";
import { texte } from "@/content/texte";
import type { WaveformData } from "@/lib/types";

export const alt = texte.stash.metaEinzel;
export const size = ogSize;
export const contentType = "image/png";

const W = 1040;
const H = 220;

/** Gespiegelte Hüllkurve als SVG-Pfad (oben voll, unten kürzer, wie im Player). */
function wavePath(data: WaveformData): string {
  const columns = 150;
  const mid = H * 0.62;
  const amps: number[] = [];
  for (let x = 0; x < columns; x++) {
    const start = Math.floor((x * data.peak.length) / columns);
    const end = Math.max(start + 1, Math.floor(((x + 1) * data.peak.length) / columns));
    let max = 0;
    for (let i = start; i < end; i++) max = Math.max(max, data.peak[i] ?? 0);
    amps.push(max / 255);
  }
  const px = (x: number) => ((x / (columns - 1)) * W).toFixed(1);
  const top = amps.map((a, x) => `L${px(x)},${(mid - Math.max(1, a * (mid - 2))).toFixed(1)}`);
  const bottom = amps.map((a, x) => `L${px(x)},${(mid + Math.max(1, a * (H - mid - 2))).toFixed(1)}`).reverse();
  return `M0,${mid} ${top.join(" ")} ${bottom.join(" ")} Z`;
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const meta = await readWipMeta(slug).catch(() => null);
  // Unbekannter Slug oder Speicherfehler: das allgemeine Bild.
  if (!meta || !meta.openLink) return Generic();

  const title = meta.title.toUpperCase();
  const fontSize = title.length > 28 ? 78 : title.length > 16 ? 104 : 140;

  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", padding: "56px 80px 48px", background: ogBackground, color: "#f6f3ff" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div style={{ display: "flex", fontSize: 40, color: "#b0aac2" }}>SKEEPZ</div>
          <div style={{ display: "flex", transform: "rotate(-7deg)", padding: "8px 22px", background: "#ffa87a", color: "#0b0910", fontSize: 38, letterSpacing: 4 }}>
            {texte.og.stempel}
          </div>
        </div>
        <div style={{ display: "flex", maxHeight: fontSize * 2.3, overflow: "hidden", fontSize, lineHeight: 1.1, color: "#0e0c10", textShadow: ogGlow, WebkitTextStroke: "2px #bff6ff" }}>
          {title}
        </div>
        <div style={{ display: "flex", justifyContent: "center" }}>
          {meta.waveform ? (
            <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
              <defs>
                <linearGradient id="heat" x1="0" y1="0" x2={W} y2="0" gradientUnits="userSpaceOnUse">
                  <stop offset="0" stopColor="#a8a6ff" />
                  <stop offset="0.55" stopColor="#ffa87a" />
                  <stop offset="1" stopColor="#fff4e6" />
                </linearGradient>
              </defs>
              <path d={wavePath(meta.waveform)} fill="url(#heat)" />
            </svg>
          ) : (
            <div style={{ display: "flex", width: W, height: 6, background: "#4a4460" }} />
          )}
        </div>
      </div>
    ),
    size,
  );
}
