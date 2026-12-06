import { ImageResponse } from "next/og";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

/** Wortmarke "S" im Thermal-Look: dunkler Kern, heller Rand, violetter Schein. */
export default function Icon() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "100%", height: "100%", background: "radial-gradient(circle at 100% 0%, #5b46c9 0%, #0e0c10 60%)", fontSize: 380, fontWeight: 700, color: "#0e0c10", textShadow: "0 0 10px #e6e0ff, 0 0 40px #a8a6ff, 0 0 90px #5b46c9", WebkitTextStroke: "6px #e6e0ff" }}>
        S
      </div>
    ),
    size,
  );
}
