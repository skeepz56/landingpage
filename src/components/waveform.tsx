"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { WaveformData } from "@/lib/types";

export function formatTime(seconds?: number): string {
  if (seconds == null || !Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/**
 * Durchgehende Hüllkurve (oben groß, unten gespiegelt und kürzer).
 * Die Höhe wird auf den Dynamikbereich des Tracks gespreizt: Auch bei laut gemasterten
 * Beats, deren Spitzen fast durchgehend am Maximum liegen, bleiben Kicks und Pausen sichtbar.
 */
function envelope(values: number[], width: number, height: number): Path2D {
  const mid = height * 0.62;
  const columns = Math.max(2, Math.round(width));
  const sorted = [...values].sort((a, b) => a - b);
  const low = sorted[Math.floor(sorted.length * 0.05)] ?? 0;
  const high = sorted[sorted.length - 1] || 1;
  const floor = low * 0.7;
  const amps: number[] = [];
  for (let x = 0; x < columns; x++) {
    const start = Math.floor((x * values.length) / columns);
    const end = Math.max(start + 1, Math.floor(((x + 1) * values.length) / columns));
    let max = 0;
    let sum = 0;
    for (let i = start; i < end; i++) {
      const v = values[i] ?? 0;
      max = Math.max(max, v);
      sum += v;
    }
    // Zwischen Mittelwert und Maximum: Transienten bleiben, ohne alles zu füllen.
    const value = (max + sum / (end - start)) / 2;
    amps.push(Math.pow(Math.max(0, value - floor) / Math.max(1, high - floor), 1.8));
  }
  const path = new Path2D();
  const px = (x: number) => (x / (columns - 1)) * width;
  path.moveTo(0, mid);
  amps.forEach((a, x) => path.lineTo(px(x), mid - Math.max(0.5, a * (mid - 1))));
  for (let x = columns - 1; x >= 0; x--) {
    path.lineTo(px(x), mid + Math.max(0.5, amps[x] * (height - mid - 1)));
  }
  path.closePath();
  return path;
}

interface Props {
  data?: WaveformData;
  current: number;
  duration: number;
  label: string;
  onSeek: (seconds: number) => void;
}

export function Waveform({ data, current, duration, label, onSeek }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [hover, setHover] = useState<number | null>(null);
  const dragging = useRef(false);
  const progress = duration > 0 ? Math.min(1, current / duration) : 0;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(([entry]) => {
      setSize({ w: entry.contentRect.width, h: entry.contentRect.height });
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !size.w) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(size.w * dpr);
    canvas.height = Math.round(size.h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (!data) {
      // Noch keine Analyse: nur eine ruhige Zeitachse, keine erfundene Waveform.
      ctx.fillStyle = "#4a4460";
      ctx.fillRect(0, size.h * 0.62 - 1, size.w, 2);
      ctx.fillStyle = "#d2ff5a";
      ctx.fillRect(0, size.h * 0.62 - 1, size.w * progress, 2);
      return;
    }

    // Bis zu 2 Stützpunkte pro CSS-Pixel.
    const resolution = Math.min(2, dpr);
    const peak = envelope(data.peak, size.w * resolution, size.h);
    const rms = envelope(data.rms, size.w * resolution, size.h);
    const scale = 1 / resolution;
    const paint = (from: number, to: number, peakColor: string, rmsColor: string) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(from, 0, Math.max(0, to - from), size.h);
      ctx.clip();
      ctx.scale(scale, 1);
      ctx.fillStyle = peakColor;
      ctx.fill(peak);
      ctx.fillStyle = rmsColor;
      ctx.fill(rms);
      ctx.restore();
    };

    const played = size.w * progress;
    paint(0, played, "#8fae3a", "#d2ff5a");
    paint(played, size.w, "#4a4460", "#827a9e");
    if (hover != null) {
      const x = size.w * hover;
      if (x > played) paint(played, x, "#6d6690", "#b9b0ff");
      ctx.fillStyle = "#f4f0ff";
      ctx.fillRect(x - 0.5, 0, 1, size.h);
    }
    ctx.fillStyle = "#f4f0ff";
    ctx.fillRect(Math.max(0, played - 1), 0, 2, size.h);
  }, [data, size, progress, hover]);

  const ratio = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
  };

  const step = (key: string): number | null => {
    if (key === "ArrowRight" || key === "ArrowUp") return current + 5;
    if (key === "ArrowLeft" || key === "ArrowDown") return current - 5;
    if (key === "PageUp") return current + 15;
    if (key === "PageDown") return current - 15;
    if (key === "Home") return 0;
    if (key === "End") return duration;
    return null;
  };

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(current)}
      aria-valuetext={`${formatTime(current)} von ${formatTime(duration)}`}
      className="relative cursor-pointer touch-pan-y select-none"
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        dragging.current = true;
        onSeek(ratio(e) * duration);
      }}
      onPointerMove={(e) => {
        if (e.pointerType === "mouse") setHover(ratio(e));
        if (dragging.current) onSeek(ratio(e) * duration);
      }}
      onPointerUp={() => (dragging.current = false)}
      onPointerCancel={() => (dragging.current = false)}
      onPointerLeave={() => setHover(null)}
      onKeyDown={(e) => {
        const next = step(e.key);
        if (next == null) return;
        e.preventDefault();
        onSeek(next);
      }}
    >
      <canvas ref={canvasRef} aria-hidden="true" className="block h-24 w-full sm:h-32" />
      {hover != null && duration > 0 ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 -translate-x-1/2 rounded bg-ink px-1.5 py-0.5 font-mono text-xs text-bg"
          style={{ left: `clamp(1.5rem, ${hover * 100}%, calc(100% - 1.5rem))` }}
        >
          {formatTime(hover * duration)}
        </span>
      ) : null}
    </div>
  );
}
