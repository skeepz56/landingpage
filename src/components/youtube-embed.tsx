"use client";

import Image from "next/image";
import { ViewTransition, useEffect, useLayoutEffect, useRef, useState } from "react";
import { reactive } from "@/lib/reactive";
import { bpm } from "@/content/bpm";
import { playback, useEverStarted, useVideo } from "@/lib/playback";
import { WIP_PLAY_EVENT, usePlayerActions } from "@/components/player-provider";
import { PlayIcon } from "@/components/icons";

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

const ORIGIN = "https://www.youtube-nocookie.com";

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
  const { pause } = usePlayerActions();
  const loaded = !hidden && video?.id === videoId;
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
        playback.stop(videoId);
        setHidden(true);
      });
    };
  }, [videoId]);

  // Status und Position des Players mitlesen (Protokoll der YouTube-iframe-API).
  useEffect(() => {
    if (!loaded) return;
    let state = -1;
    let heard = false;
    const send = (message: object) =>
      frame.current?.contentWindow?.postMessage(JSON.stringify(message), ORIGIN);
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || typeof event.data !== "string") return;
      let data: { info?: unknown };
      try {
        data = JSON.parse(event.data);
      } catch {
        return;
      }
      // Der Player schickt "infoDelivery" (info = Objekt) und "onStateChange" (info = Zahl).
      let info: { playerState?: number; currentTime?: number } | undefined;
      if (typeof data.info === "number") info = { playerState: data.info };
      else if (data.info && typeof data.info === "object") info = data.info;
      if (!info) return;
      if (!heard) {
        heard = true;
        window.clearInterval(hello);
        send({ event: "command", func: "addEventListener", args: ["onStateChange"] });
      }
      if (typeof info.playerState === "number" && info.playerState !== state) {
        state = info.playerState;
        if (state === 1) {
          pause();
          reactive.autoOn();
          playback.setPlaying(videoId, true);
        } else if (state === 0 || state === 2) {
          playback.setPlaying(videoId, false);
          if (state === 0) playback.ended(videoId);
        }
      }
      if (state !== 1) reactive.videoStopped(videoId);
      else {
        // Ohne currentTime (z. B. direkt nach onStateChange) läuft die Position ab der letzten bekannten Zeit weiter.
        const time = typeof info.currentTime === "number" ? info.currentTime : undefined;
        reactive.videoPlaying(videoId, time, given || bpm.videos[videoId] || 0);
      }
    };
    // Nie zwei Quellen gleichzeitig: Video und WIP-Track pausieren sich gegenseitig.
    pause();
    const stopVideo = () => send({ event: "command", func: "pauseVideo", args: [] });
    window.addEventListener(WIP_PLAY_EVENT, stopVideo);
    // Der Player antwortet erst, wenn er geladen ist: kurz wiederholt anmelden.
    let tries = 0;
    // Sobald die erste Nachricht des Players ankommt, ist die Anmeldung geglückt.
    const hello = window.setInterval(() => {
      send({ event: "listening", id: videoId, channel: "widget" });
      if (++tries >= 60) window.clearInterval(hello);
    }, 500);
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      window.removeEventListener(WIP_PLAY_EVENT, stopVideo);
      window.clearInterval(hello);
      reactive.videoStopped(videoId);
    };
  }, [loaded, videoId, pause, given]);

  return (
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
  );
}
