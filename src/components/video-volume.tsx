"use client";

import { useEffect, useState, type CSSProperties, type KeyboardEvent } from "react";
import { VolumeIcon } from "@/components/icons";
import { usePlayer } from "@/components/player-provider";
import { texte } from "@/content/texte";
import { shortcuts } from "@/lib/shortcuts";
import { volumeWorks } from "@/lib/volume-support";

const t = texte.videoLautstaerke;

/**
 * Eigene Lautstärke unter dem YouTube-Embed (YouTubes Regler klappt beim Verlassen zu). Gemeinsamer Zustand mit dem
 * Stash-Player; `useVideoBridge` gibt ihn an das iframe weiter. Nie über dem iframe. Nur rendern, solange das Video geladen ist.
 * Auf iOS lässt sich `volume` nicht setzen: dort nur der Stumm-Knopf.
 */
export function VideoVolume({ className = "" }: { className?: string }) {
  const { level, toggleMute, changeVolume } = usePlayer();
  const [canVolume, setCanVolume] = useState(true);

  useEffect(() => {
    const id = window.setTimeout(() => setCanVolume(volumeWorks()), 0);
    return () => window.clearTimeout(id);
  }, []);

  // M = Stumm, nur mit Fokus in dieser Leiste (WCAG 2.1.4, abschaltbar wie die anderen Kürzel).
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key.toLowerCase() !== "m" || e.repeat || e.metaKey || e.ctrlKey || e.altKey || !shortcuts.enabled()) return;
    toggleMute();
    e.preventDefault();
  };

  return (
    <div role="group" aria-label={t.gruppe} onKeyDown={onKeyDown} className={`video-volume flex items-center gap-2 ${className}`}>
      <button
        type="button"
        className="ctl"
        aria-label={level === 0 ? t.tonAn : t.stumm}
        aria-pressed={level === 0}
        onClick={toggleMute}
      >
        <VolumeIcon level={level} className="size-5" />
      </button>
      {canVolume ? (
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={level}
          onChange={(e) => changeVolume(Number(e.target.value))}
          aria-label={t.regler}
          aria-valuetext={`${Math.round(level * 100)} Prozent`}
          className="volume-range w-28"
          style={{ "--fill": `${level * 100}%` } as CSSProperties}
        />
      ) : null}
    </div>
  );
}
