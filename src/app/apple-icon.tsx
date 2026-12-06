import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Wortmarke "S" im Thermal-Look: dunkler Kern, heller Rand, violetter Schein. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "100%", height: "100%", background: "radial-gradient(circle at 100% 0%, #5b46c9 0%, #0e0c10 60%)", fontSize: 134, fontWeight: 700, color: "#0e0c10", textShadow: "0 0 4px #e6e0ff, 0 0 16px #a8a6ff, 0 0 34px #5b46c9", WebkitTextStroke: "3px #e6e0ff" }}>
        S
      </div>
    ),
    size,
  );
}
