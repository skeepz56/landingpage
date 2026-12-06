"use client";

import Image from "next/image";
import { ViewTransition, useLayoutEffect, useRef, useState } from "react";
import { reactive } from "@/lib/reactive";
import { playback, useEverStarted, useVideo } from "@/lib/playback";
import { YOUTUBE_ORIGIN as ORIGIN, useVideoBridge } from "@/components/use-video-bridge";
import { PlayIcon } from "@/components/icons";
import { VideoVolume } from "@/components/video-volume";

interface Props {
  videoId: string;
  title: string;
  thumbnail: string;
  priority?: boolean;
  /** Große Ansicht: zuerst das 1280er-Vorschaubild versuchen. */
  hiRes?: boolean;
  /** Hero-Karte: Play-Badge atmet bis zum ersten Abspielen, bei Hover/Fokus wächst es mit Lime-Schein. */
  hero?: boolean;
  /** Tempo aus den Beat-Angaben; ohne Wert gilt src/content/bpm.ts, sonst weiches Schwellen. */
  bpm?: number;
}

/** Click-to-play: das YouTube-iframe lädt erst nach Klick (youtube-nocookie). */
export function YouTubeEmbed({ videoId, title, thumbnail, priority, hiRes, hero, bpm: given }: Props) {
  const video = useVideo();
  const everStarted = useEverStarted();
  /** Seite liegt versteckt im Hintergrund (React Activity): dann nie ein iframe halten. */
  const [hidden, setHidden] = useState(false);
  /** Große Ansicht: 0 = maxres, 1 = sddefault, 2 = mitgeliefertes Bild. */
  const [hiResStep, setHiResStep] = useState(0);
  const alive = useRef(true);
  const frame = useRef<HTMLIFrameElement>(null);
  // Läuft der Beat im Radio, hält die Radio-Leiste den Player; die Karte zeigt nur das Cover.
  const loaded = !hidden && video?.id === videoId && !video.radio;
  const cover =
    hiRes && hiResStep === 0
      ? `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`
      : hiRes && hiResStep === 1
        ? `https://i.ytimg.com/vi/${videoId}/sddefault.jpg`
        : thumbnail;

  // Verlässt man die Seite (oder filtert die Karte weg), endet das Video.
  useLayoutEffect(() => {
    alive.current = true;
    queueMicrotask(() => {
      if (alive.current) setHidden(false);
    });
    return () => {
      alive.current = false;
      queueMicrotask(() => {
        if (alive.current) return;
        playback.release(videoId);
        setHidden(true);
      });
    };
  }, [videoId]);

  useVideoBridge(frame, videoId, loaded, given);

  return (
    <>
    <ViewTransition name={`beat-cover-${videoId}`} share="morph" default="none">
      <div
        className="relative aspect-video w-full overflow-hidden rounded-md bg-surface bg-cover bg-center"
        // Kleines Bild als Platzhalter, bis das große da ist (nur lokale Dateien).
        style={hiRes && thumbnail.startsWith("/") ? { backgroundImage: `url(${thumbnail})` } : undefined}
      >
        {loaded ? (
          <iframe
            ref={frame}
            src={`${ORIGIN}/embed/${videoId}?autoplay=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}`}
            title={title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="absolute inset-0 size-full"
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              reactive.autoOn();
              playback.start(videoId, title);
            }}
            aria-label={`${title} abspielen`}
            className={`group absolute inset-0 cursor-pointer focus-visible:-outline-offset-4 ${hero ? "hero-play" : ""}`}
          >
            <Image
              src={cover}
              // YouTube liefert die passenden Größen selbst; kein Umweg über den Bild-Server.
              unoptimized={cover.startsWith("https://i.ytimg.com/")}
              onError={hiRes && hiResStep < 2 ? () => setHiResStep((s) => s + 1) : undefined}
              alt=""
              fill
              priority={priority}
              sizes={hiRes ? "(max-width: 896px) 100vw, 896px" : "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"}
              className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            />
            <span
              className={`absolute bottom-3 left-3 grid size-12 place-items-center rounded-md bg-accent-2 text-bg ${hero ? "play-badge" : ""}`}
              data-breathe={hero && !everStarted ? "" : undefined}
            >
              <PlayIcon className="ml-0.5 size-5" />
            </span>
          </button>
        )}
      </div>
    </ViewTransition>
    {loaded ? <VideoVolume className="mt-1" /> : null}
    </>
  );
}
