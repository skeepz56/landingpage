"use client";

import type { CSSProperties, PointerEvent, ReactNode } from "react";
import { effects } from "@/lib/effects";
import { useVideo } from "@/lib/playback";

interface Props {
  videoId: string;
  foil?: boolean;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

/**
 * Rahmen um ein Video: markiert "geladen" und "läuft". Mit `foil` kippt und glänzt er unter
 * dem Zeiger, aber nie, während sein Video geladen ist.
 */
export function LiveCard({ videoId, foil, className = "", style, children }: Props) {
  const video = useVideo();
  const loaded = video?.id === videoId;

  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (loaded || e.pointerType === "touch" || effects.still()) return;
    const el = e.currentTarget;
    const box = el.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width;
    const y = (e.clientY - box.top) / box.height;
    el.style.setProperty("--x", `${x * 100}%`);
    el.style.setProperty("--y", `${y * 100}%`);
    el.style.setProperty("--rx", `${(0.5 - y) * 16}deg`);
    el.style.setProperty("--ry", `${(x - 0.5) * 18}deg`);
  };

  /** Touch: ein einmaliger Glanz-Sweep, ohne Kippen. */
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (loaded || e.pointerType !== "touch" || effects.still()) return;
    const el = e.currentTarget;
    el.removeAttribute("data-sweep");
    void el.offsetWidth; // Animation neu starten
    el.setAttribute("data-sweep", "");
  };

  const leave = (e: PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    // Winkel auf 0 setzen statt entfernen: die Karte federt weich zurück.
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.style.removeProperty("--x");
    el.style.removeProperty("--y");
  };

  return (
    <div
      className={`${foil ? "foil" : ""} ${className}`}
      style={style}
      data-loaded={loaded || undefined}
      data-playing={(loaded && video.playing) || undefined}
      onPointerDown={foil ? down : undefined}
      onAnimationEnd={foil ? (e) => e.target === e.currentTarget && e.currentTarget.removeAttribute("data-sweep") : undefined}
      onPointerMove={foil ? move : undefined}
      onPointerLeave={foil ? leave : undefined}
    >
      {children}
    </div>
  );
}
