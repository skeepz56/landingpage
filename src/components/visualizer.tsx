"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { LightField } from "@/components/light-field";
import { useReactive } from "@/components/reactive-toggle";
import { WaveRing } from "@/components/wave-ring";
import { WipPlayer } from "@/components/wip-player";
import { YouTubeEmbed } from "@/components/youtube-embed";
import { texte } from "@/content/texte";
import { playback } from "@/lib/playback";
import { reactive } from "@/lib/reactive";
import type { WipTrack } from "@/lib/types";

export type VisualizerSource =
  | { kind: "track"; track: WipTrack }
  | { kind: "beat"; id: string; title: string; name: string; thumbnail: string; bpm?: number };

const t = texte.visualizer;

/** Bühne: Lichtfeld groß, Thermal-Titel, Waveform-Ring, Player in der Ecke; Vollbild per Knopf (Fullscreen-API). */
export function Visualizer({ source, back }: { source: VisualizerSource; back: { href: string; label: string } }) {
  const stage = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);
  const canFull = useSyncExternalStore(() => () => {}, () => document.fullscreenEnabled, () => false);
  const on = useReactive();
  const isTrack = source.kind === "track";
  const title = isTrack ? source.track.title : source.name;

  useEffect(() => {
    const change = () => setFull(document.fullscreenElement === stage.current);
    document.addEventListener("fullscreenchange", change);
    return () => document.removeEventListener("fullscreenchange", change);
  }, []);

  async function toggleFull() {
    if (document.fullscreenElement) return void (await document.exitFullscreen().catch(() => {}));
    await stage.current?.requestFullscreen().catch(() => {});
    // Auf Knopfdruck darf auch das Video starten (Nutzergeste).
    if (source.kind === "beat") {
      reactive.autoOn();
      playback.start(source.id, source.title);
    }
  }

  const waveform = isTrack ? source.track.waveform : undefined;

  return (
    <div ref={stage} className="visualizer relative isolate flex min-h-dvh flex-col overflow-hidden px-4 pb-6 pt-24 sm:px-8">
      <LightField stage />
      <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-4">
        <div className="relative w-[min(72vmin,34rem)]">
          <WaveRing waveform={waveform} duration={isTrack ? source.track.duration : undefined} className="aspect-square w-full" />
          <h1 className="thermal pointer-events-none absolute inset-0 grid place-items-center px-[18%] text-center text-[clamp(1.4rem,6vmin,3rem)] uppercase leading-tight break-words">
            <span>{title}</span>
          </h1>
          <p className="sr-only">{t.ring}</p>
        </div>
      </div>
      <div className="relative z-10 mt-4 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {canFull ? (
            <button type="button" className="btn btn-lime" aria-pressed={full} onClick={toggleFull}>
              {full ? t.vollbildEnde : t.vollbild}
            </button>
          ) : null}
          {on ? null : (
            <>
              <p className="text-sm text-muted">{t.reactAus}</p>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => reactive.toggle()}>
                {t.reactAn}
              </button>
            </>
          )}
          {full ? null : (
            <Link href={back.href} className="btn btn-ghost btn-sm">
              {back.label}
            </Link>
          )}
        </div>
        {source.kind === "beat" ? (
          // Das Video liegt neben den Knöpfen und wird von nichts überdeckt.
          <div className="w-56 shrink-0 sm:w-72">
            <YouTubeEmbed videoId={source.id} title={source.title} thumbnail={source.thumbnail} bpm={source.bpm} />
          </div>
        ) : null}
      </div>
      {source.kind === "track" ? (
        <div className="relative z-10 mt-4 w-full max-w-3xl self-center">
          <WipPlayer key={source.track.slug} tracks={[source.track]} />
        </div>
      ) : null}
    </div>
  );
}
