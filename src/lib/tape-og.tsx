import { ImageResponse } from "next/og";
import { ogBackground, ogGlow, ogSize } from "@/lib/og";
import { texte } from "@/content/texte";

const LINES = 5;

/** Vorschaubild eines Tapes (/t/<id>): Titel im Thermal-Stil und eine kleine Track-Liste. */
export function tapeOgImage(title: string, trackTitles: string[]) {
  const name = title.toUpperCase();
  const fontSize = name.length > 28 ? 78 : name.length > 16 ? 104 : 130;
  const shown = trackTitles.slice(0, LINES);
  const rest = trackTitles.length - shown.length;

  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", padding: "56px 80px 48px", background: ogBackground, color: "#f6f3ff" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div style={{ display: "flex", fontSize: 40, color: "#b0aac2" }}>SKEEPZ</div>
          <div style={{ display: "flex", transform: "rotate(-7deg)", padding: "8px 22px", background: "#ffa87a", color: "#0b0910", fontSize: 38, letterSpacing: 4 }}>
            {texte.tape.stempel}
          </div>
        </div>
        <div style={{ display: "flex", maxHeight: fontSize * 2.3, overflow: "hidden", fontSize, lineHeight: 1.1, color: "#0e0c10", textShadow: ogGlow, WebkitTextStroke: "2px #bff6ff" }}>
          {name}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 30, color: "#d9d4ec" }}>
          {shown.map((t, i) => (
            <div key={i} style={{ display: "flex", maxHeight: 40, overflow: "hidden" }}>
              {String(i + 1).padStart(2, "0")}  {t.length > 54 ? `${t.slice(0, 53)}…` : t}
            </div>
          ))}
          {rest > 0 ? <div style={{ display: "flex", color: "#ffa87a" }}>+ {rest} {texte.tape.weitere}</div> : null}
        </div>
      </div>
    ),
    ogSize,
  );
}
