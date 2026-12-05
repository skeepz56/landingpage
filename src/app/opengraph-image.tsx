import { ImageResponse } from "next/og";
import { texte } from "@/content/texte";

export const alt = "skeepz Beats";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  const glow = "0 0 6px #bff6ff, 0 0 24px #5fe8ff, 0 0 52px #6dff5a, 0 0 96px #ff6a5a";
  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 40, width: "100%", height: "100%", background: "radial-gradient(circle at 100% 0%, #5b46c9 0%, #0e0c10 55%)", color: "#f6f3ff" }}>
        <div style={{ display: "flex", fontSize: 230, color: "#0e0c10", textShadow: glow }}>SKEEPZ</div>
        <div style={{ display: "flex", fontSize: 54 }}>{`${texte.start.titelZeile1} ${texte.start.titelZeile2}`}</div>
      </div>
    ),
    size,
  );
}
