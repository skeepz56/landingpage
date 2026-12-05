"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { reactive } from "@/lib/reactive";
import { bpm } from "@/content/bpm";
import { WIP_PLAY_EVENT, usePlayer } from "@/components/player-provider";
import { PlayIcon } from "@/components/icons";

interface Props {
  videoId: string;
  title: string;
  thumbnail: string;
  priority?: boolean;
}

/** Click-to-play: das YouTube-iframe lädt erst nach Klick (youtube-nocookie). */
export function YouTubeEmbed({ videoId, title, thumbnail, priority }: Props) {
  const [playing, setPlaying] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const { pause } = usePlayer();

  // Status und Position des Players mitlesen (Protokoll der YouTube-iframe-API).
  useEffect(() => {
    if (!playing) return;
    let state = -1;
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || typeof event.data !== "string") return;
      let info: { playerState?: number; currentTime?: number } | undefined;
      try {
        info = JSON.parse(event.data).info;
      } catch {
        return;
      }
      if (!info || typeof info !== "object") return;
      if (typeof info.playerState === "number") state = info.playerState;
      if (state !== 1) reactive.videoStopped(videoId);
      else if (typeof info.currentTime === "number") {
        reactive.videoPlaying(videoId, info.currentTime, bpm.videos[videoId] || bpm.standard);
      }
    };
    window.addEventListener("message", onMessage);
    // Nie zwei Quellen gleichzeitig: Video und WIP-Track pausieren sich gegenseitig.
    pause();
    const stopVideo = () =>
      frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func: "pauseVideo", args: [] }), "https://www.youtube-nocookie.com");
    window.addEventListener(WIP_PLAY_EVENT, stopVideo);
    // Der Player antwortet erst, wenn er geladen ist: kurz wiederholt anmelden.
    let tries = 0;
    const hello = window.setInterval(() => {
      frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: videoId }), "https://www.youtube-nocookie.com");
      if (++tries >= 20) window.clearInterval(hello);
    }, 500);
    return () => {
      window.removeEventListener("message", onMessage);
      window.removeEventListener(WIP_PLAY_EVENT, stopVideo);
      window.clearInterval(hello);
      reactive.videoStopped(videoId);
    };
  }, [playing, videoId, pause]);

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-md bg-surface">
      {playing ? (
        <iframe
          ref={frame}
          src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&enablejsapi=1`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 size-full"
        />
      ) : (
        <button type="button" onClick={() => setPlaying(true)} aria-label={`${title} abspielen`} className="group absolute inset-0 cursor-pointer">
          <Image
            src={thumbnail}
            alt=""
            fill
            priority={priority}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
          <span className="absolute bottom-3 left-3 grid size-12 place-items-center rounded-md bg-accent-2 text-bg">
            <PlayIcon className="ml-0.5 size-5" />
          </span>
        </button>
      )}
    </div>
  );
}
