"use client";

import { useEffect, useRef } from "react";
import { playerTime } from "@/components/player-provider";
import { effects, usePaused } from "@/lib/effects";
import type { WaveformData } from "@/lib/types";

const BARS = 96;
/** Farbverlauf der Balken: periwinkle, ice, lime, peach (DESIGN.md-Tokens). */
const STOPS: [number, number, number][] = [
  [168, 166, 255],
  [114, 242, 242],
  [210, 255, 90],
  [255, 168, 122],
];

function color(t: number, alpha = 1): string {
  const x = Math.min(0.999, Math.max(0, t)) * (STOPS.length - 1);
  const i = Math.floor(x);
  const f = x - i;
  const [a, b] = [STOPS[i], STOPS[i + 1]];
  return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * f)).join(" ")} / ${alpha})`;
}

/** Feste Pseudo-Zufallszahl 0 bis 1 (gleich bei jedem Aufruf, kein Flackern). */
const noise = (i: number) => {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

interface Props {
  /** WIP-Track: Hüllkurve aus der gespeicherten Waveform an der Abspielposition. */
  waveform?: WaveformData;
  duration?: number;
  className?: string;
}

/**
 * Ring aus Balken, gesteuert von --beat (setzt das globale Lichtfeld, 0 bis 1, schon geglättet: nie ein Stroboskop).
 * WIP: Balkenlänge aus der Waveform rund um die Abspielposition. YouTube: ruhige feste Form, die im Beat atmet.
 * Bei „Effekte aus“ oder reduzierter Bewegung wird einmal gezeichnet, ohne Schleife.
 */
export function WaveRing({ waveform, duration = 0, className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const paused = usePaused();

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const root = document.documentElement;
    const still = effects.still();
    let frame = 0;
    let last = 0;
    let time = 0;

    const amplitude = (j: number, progress: number, tick: number): number => {
      const peak = waveform?.peak;
      if (peak?.length) {
        // Spiegelsymmetrisch: linke und rechte Hälfte zeigen dieselbe Hüllkurve, ein Balken je ca. 2 Peak-Werte.
        const at = Math.floor(progress * peak.length) + j * 2;
        return 0.12 + 0.88 * (peak[Math.min(peak.length - 1, at)] / 255);
      }
      return 0.3 + 0.4 * noise(j + Math.floor(tick * 0.4) * 0.37);
    };

    const draw = (beat: number) => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const size = Math.max(1, Math.round(canvas.clientWidth * dpr));
      if (canvas.width !== size || canvas.height !== size) {
        canvas.width = size;
        canvas.height = size;
      }
      const c = size / 2;
      const inner = c * 0.62;
      const reach = c * 0.34;
      ctx.clearRect(0, 0, size, size);
      ctx.lineCap = "round";
      ctx.lineWidth = Math.max(2, size * 0.011);
      const progress = waveform && duration > 0 ? Math.min(1, playerTime.get() / duration) : 0;
      for (let i = 0; i < BARS; i++) {
        const j = i < BARS / 2 ? i : BARS - 1 - i;
        const len = reach * amplitude(j, progress, time) * (0.45 + 0.55 * beat);
        const angle = (i / BARS) * Math.PI * 2 - Math.PI / 2;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        ctx.strokeStyle = color(j / (BARS / 2));
        ctx.beginPath();
        ctx.moveTo(c + cos * inner, c + sin * inner);
        ctx.lineTo(c + cos * (inner + Math.max(size * 0.012, len)), c + sin * (inner + Math.max(size * 0.012, len)));
        ctx.stroke();
      }
    };

    if (still || paused) {
      draw(0.4);
      const redraw = () => draw(0.4);
      window.addEventListener("resize", redraw);
      return () => window.removeEventListener("resize", redraw);
    }

    const style = getComputedStyle(root);
    const render = (now: number) => {
      frame = requestAnimationFrame(render);
      if (document.hidden || now - last < 33) return;
      time += (now - last) / 1000;
      last = now;
      const given = parseFloat(style.getPropertyValue("--beat"));
      draw(Number.isFinite(given) ? given : 0);
    };
    frame = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frame);
  }, [waveform, duration, paused]);

  return <canvas ref={ref} role="img" aria-label="" aria-hidden="true" className={className} />;
}
