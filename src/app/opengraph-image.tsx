import { ImageResponse } from "next/og";

export const alt = "skeepz: Beats, die drücken.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  const bars = [30, 62, 48, 86, 56, 100, 40, 74, 52, 92, 34, 66, 80, 44, 70, 38, 88, 50, 60, 28];
  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", background: "#0b0910", color: "#f6f3ff", padding: 72 }}>
        <div style={{ display: "flex", fontSize: 190, color: "#d2ff5a" }}>skeepz</div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 12, height: 180 }}>
          {bars.map((h, i) => (
            <div key={i} style={{ display: "flex", width: 41, height: `${h}%`, background: "#b9b0ff" }} />
          ))}
        </div>
        <div style={{ display: "flex", fontSize: 52 }}>Beats, die drücken.</div>
      </div>
    ),
    size,
  );
}
