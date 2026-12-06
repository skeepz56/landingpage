"use client";

import { useEffect, useRef } from "react";
import { effects } from "@/lib/effects";
import { visibleLoop } from "@/lib/loop";

/** Farbskala der Wärmekamera: kalt (Hintergrund) bis heiß. */
const STOPS = [[14, 12, 16], [76, 51, 184], [168, 166, 255], [114, 242, 242], [210, 255, 90], [255, 168, 122], [255, 244, 230]];
const LUT = Array.from({ length: 256 }, (_, i) => {
  const t = (i / 255) * (STOPS.length - 1);
  const a = Math.min(STOPS.length - 2, Math.floor(t));
  return STOPS[a].map((v, k) => v + (STOPS[a + 1][k] - v) * (t - a));
});
/** Die Wärme wird in 1/3 der Auflösung gerechnet und beim Hochskalieren weichgezeichnet. */
const SCALE = 3;

/**
 * Großer Titel als Wärmebild: Zeiger oder Finger hinterlassen eine Spur, sonst wandert die Wärme selbst.
 * Die echte Überschrift steht im HTML (SEO, Screenreader, Anzeige ohne JavaScript/Canvas); das
 * Canvas zeichnet die Buchstaben genau an ihren Positionen nach und blendet sie dann optisch aus.
 */
export function HeroTitle({ lines }: { lines: string[] }) {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const box = stage.current;
    const view = canvas.current;
    const heading = title.current;
    const g = view?.getContext("2d");
    if (!box || !view || !heading || !g || window.matchMedia("(forced-colors: active)").matches) return;

    const layer = () => document.createElement("canvas");
    const color = layer();
    const mask = layer();
    const outline = layer();
    const letters = layer();
    /** Leuchtrand der Buchstaben: ändert sich nur beim Vermessen, daher einmal vorgerendert statt shadowBlur pro Frame. */
    const glow = layer();
    const c = color.getContext("2d")!;
    const gl = glow.getContext("2d")!;
    const m = mask.getContext("2d")!;
    const o = outline.getContext("2d")!;
    const l = letters.getContext("2d")!;

    /** Wärme je Pixel (0–255) im Speicher: kein getImageData pro Frame. */
    let heat = new Float32Array(0);
    let heatW = 0;
    let heatH = 0;
    let out: ImageData | null = null;
    let width = 0;
    let height = 0;
    let ready = false;
    /** Weichzeichner beim Hochskalieren; hängt von Skalierung und Pixeldichte ab. */
    let soft = "none";
    let dead = false;
    let time = 0;
    let last = 0;
    let pointer = { x: 0, y: 0 };
    let moved = -1e9;
    /** Lage der Schrift im Canvas, damit die Wärme über den Buchstaben wandert. */
    let area = { x: 0, y: 0, w: 0, h: 0 };

    /** Weiche Wärmequelle: linearer Abfall bis zum Radius, additiv. */
    function blob(x: number, y: number, r: number, alpha: number) {
      const x0 = Math.max(0, Math.floor(x - r));
      const x1 = Math.min(heatW - 1, Math.ceil(x + r));
      const y0 = Math.max(0, Math.floor(y - r));
      const y1 = Math.min(heatH - 1, Math.ceil(y + r));
      for (let py = y0; py <= y1; py++) {
        for (let px = x0; px <= x1; px++) {
          const d = Math.hypot(px - x, py - y);
          if (d < r) {
            const i = py * heatW + px;
            heat[i] = Math.min(255, heat[i] + 255 * alpha * (1 - d / r));
          }
        }
      }
    }

    function paint() {
      time += 0.033;
      for (let i = 0; i < heat.length; i++) heat[i] *= 0.935;
      const r = Math.max(9, (area.h / SCALE) * 0.2);
      if (performance.now() - moved < 1800) blob(pointer.x / SCALE, pointer.y / SCALE, r, 0.4);
      else {
        const at = (fx: number, fy: number) => [(area.x + area.w * fx) / SCALE, (area.y + area.h * fy) / SCALE] as const;
        blob(...at(0.5 + 0.45 * Math.sin(time * 0.7), 0.5 + 0.4 * Math.sin(time * 1.13)), r * 1.3, 0.2);
        blob(...at(0.5 + 0.4 * Math.cos(time * 0.53), 0.5 + 0.34 * Math.cos(time * 0.91)), r, 0.15);
      }

      const px = out!.data;
      for (let n = 0, i = 0; n < heat.length; n++, i += 4) {
        const v = Math.round(heat[n]);
        const rgb = LUT[v];
        px[i] = rgb[0];
        px[i + 1] = rgb[1];
        px[i + 2] = rgb[2];
        // Sanfte Alpha-Kurve: kein harter Einsatz, die heißeste Stufe wird weich erreicht.
        const t = v / 255;
        px[i + 3] = 255 * Math.min(1, t * 1.5) ** 1.15 * (1 - 0.15 * t * t);
      }
      c.putImageData(out!, 0, 0);

      // Buchstaben: dunkler violetter Kern, darüber die Wärme.
      l.globalCompositeOperation = "source-over";
      l.fillStyle = "#241c52";
      l.fillRect(0, 0, letters.width, letters.height);
      l.filter = soft;
      l.drawImage(color, 0, 0, letters.width, letters.height);
      l.filter = "none";
      l.globalCompositeOperation = "destination-in";
      l.drawImage(mask, 0, 0);

      g!.clearRect(0, 0, view!.width, view!.height);
      g!.globalAlpha = 0.3;
      g!.filter = soft;
      g!.drawImage(color, 0, 0, view!.width, view!.height);
      g!.filter = "none";
      g!.globalAlpha = 1;
      g!.drawImage(glow, 0, 0);
      g!.drawImage(letters, 0, 0);
      g!.drawImage(outline, 0, 0);
    }

    /** Canvas an die Größe anpassen und die Schrift Zeichen für Zeichen aus dem HTML übernehmen. */
    function measure() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      // offsetWidth/Height statt Rect: unabhängig von laufenden Transformationen.
      width = view!.offsetWidth;
      height = view!.offsetHeight;
      ready = false;
      delete box!.dataset.live;
      if (!width || !height) return;
      view!.width = mask.width = outline.width = letters.width = glow.width = Math.round(width * dpr);
      view!.height = mask.height = outline.height = letters.height = glow.height = Math.round(height * dpr);
      soft = `blur(${(SCALE * dpr * 0.7).toFixed(1)}px)`;
      for (const ctx of [l, g!]) {
        // Größenänderung setzt den Zustand zurück: hier neu einstellen.
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
      }
      heatW = color.width = Math.ceil(width / SCALE);
      heatH = color.height = Math.ceil(height / SCALE);
      heat = new Float32Array(heatW * heatH);
      out = c.createImageData(heatW, heatH);

      const frame = view!.getBoundingClientRect();
      const style = getComputedStyle(heading!);
      for (const ctx of [m, o]) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.font = `${style.fontSize} ${style.fontFamily}`;
        ctx.textBaseline = "alphabetic";
      }
      m.fillStyle = "#fff";
      o.strokeStyle = "rgba(235,232,255,0.85)";
      o.lineWidth = 1.2;
      const ascent = m.measureText("M").fontBoundingBoxAscent;
      const range = document.createRange();
      const walker = document.createTreeWalker(heading!, NodeFilter.SHOW_TEXT);
      let top = Infinity;
      let left = Infinity;
      let right = 0;
      let bottom = 0;
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = node.textContent ?? "";
        for (let i = 0; i < text.length; i++) {
          if (!text[i].trim()) continue;
          range.setStart(node, i);
          range.setEnd(node, i + 1);
          const rect = range.getBoundingClientRect();
          const x = rect.left - frame.left;
          const y = rect.top - frame.top;
          m.fillText(text[i].toUpperCase(), x, y + ascent);
          o.strokeText(text[i].toUpperCase(), x, y + ascent);
          top = Math.min(top, y);
          left = Math.min(left, x);
          right = Math.max(right, x + rect.width);
          bottom = Math.max(bottom, y + rect.height);
        }
      }
      area = { x: left, y: top, w: right - left, h: bottom - top };
      // Nur der Schein: die Schrift liegt außerhalb des Bildes, ihr Schatten wird zurückversetzt hineingelegt.
      gl.clearRect(0, 0, glow.width, glow.height);
      gl.shadowColor = "rgba(127,107,255,0.95)";
      gl.shadowBlur = 38;
      gl.shadowOffsetX = glow.width;
      gl.drawImage(mask, -glow.width, 0);
      gl.shadowColor = "transparent";
      gl.shadowOffsetX = 0;
      ready = Number.isFinite(top);
    }

    function start() {
      if (dead) return;
      measure();
      if (!ready || effects.still()) return;
      // Etwas vorheizen, damit der Titel nicht kalt aufblendet.
      for (let i = 0; i < 20; i++) paint();
      box!.dataset.live = "";
    }

    const style = getComputedStyle(heading);
    let fontsReady = false;
    document.fonts.load(`${style.fontSize} ${style.fontFamily}`).finally(() => {
      fontsReady = true;
      start();
    });

    const resize = new ResizeObserver(() => {
      if (fontsReady && (view.offsetWidth !== width || view.offsetHeight !== height)) start();
    });
    resize.observe(box);

    const track = (e: PointerEvent) => {
      const rect = view.getBoundingClientRect();
      pointer = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      moved = performance.now();
    };
    box.addEventListener("pointermove", track);
    box.addEventListener("pointerdown", track);

    const stop = visibleLoop(box, (now) => {
      if (now - last < 32 || !ready || effects.still()) return;
      last = now;
      paint();
      box.dataset.live = "";
    });

    return () => {
      dead = true;
      stop();
      resize.disconnect();
      box.removeEventListener("pointermove", track);
      box.removeEventListener("pointerdown", track);
      delete box.dataset.live;
    };
  }, []);

  return (
    <div ref={stage} className="hero-cam">
      <canvas ref={canvas} aria-hidden="true" />
      <h1 ref={title} className="thermal hero-title mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        {lines.map((line, i) => (
          <span key={i} className="block">
            {line}{" "}
          </span>
        ))}
      </h1>
    </div>
  );
}
