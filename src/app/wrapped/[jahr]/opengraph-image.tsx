import { ImageResponse } from "next/og";
import Generic from "@/app/opengraph-image";
import { texte } from "@/content/texte";
import { monthName, yearStats } from "@/lib/catalog-stats";
import { ogBackground, ogGlow, ogSize } from "@/lib/og";
import { getBeats } from "@/lib/youtube";

export const alt = "Beat-Rückblick von skeepz";
export const size = ogSize;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ jahr: string }> }) {
  const { jahr } = await params;
  const year = /^\d{4}$/.test(jahr) ? Number(jahr) : undefined;
  const stats = year ? yearStats(await getBeats().catch(() => []), year) : undefined;
  if (!year || !stats) return Generic();
  const lines = [`${stats.count} ${stats.count === 1 ? texte.wrapped.beat : texte.wrapped.beats}`, stats.topMonth ? `${monthName(stats.topMonth.month)} am aktivsten` : ""].filter(Boolean);

  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: 28, width: "100%", height: "100%", padding: "0 80px", background: ogBackground, color: "#f6f3ff" }}>
        <div style={{ display: "flex", fontSize: 36, color: "#b0aac2" }}>SKEEPZ · {texte.wrapped.og}</div>
        <div style={{ display: "flex", fontSize: 260, lineHeight: 1, color: "#0e0c10", textShadow: ogGlow, WebkitTextStroke: "3px #bff6ff" }}>{year}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 44, color: "#d2ff5a" }}>
          {lines.map((line) => (
            <div key={line} style={{ display: "flex" }}>
              {line}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
