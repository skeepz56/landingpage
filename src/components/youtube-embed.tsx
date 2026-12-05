"use client";

import Image from "next/image";
import { useState } from "react";

interface YouTubeEmbedProps {
  videoId: string;
  title: string;
  thumbnail: string;
  youtubeUrl: string;
}

/**
 * Click-to-play-Fassade: iframe lädt erst nach Klick (Performance + Datenschutz).
 * Privacy-Enhanced-Mode (youtube-nocookie.com). Thumbnail ist **selbst gehostet**
 * (kein Request an i.ytimg.com vor Klick). Fallback-Link auf YouTube.
 */
export function YouTubeEmbed({ videoId, title, thumbnail, youtubeUrl }: YouTubeEmbedProps) {
  const [playing, setPlaying] = useState(false);

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-[1.05rem] border border-line bg-surface-2">
      {playing ? (
        <iframe
          // nocookie + erst nach Nutzer-Klick geladen
          src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 size-full"
        />
      ) : (
        <>
          <Image
            src={thumbnail}
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover"
          />
          <button
            type="button"
            onClick={() => setPlaying(true)}
            aria-label={`${title} abspielen`}
            className="group absolute inset-0 flex items-center justify-center bg-bg/20 transition-colors hover:bg-bg/35 focus-visible:bg-bg/35"
          >
            <span className="flex size-14 items-center justify-center rounded-full bg-accent text-accent-ink shadow-[0_0_40px_-6px_rgba(185,176,255,0.9)] transition-transform group-hover:scale-110">
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="ml-0.5 size-6">
                <path d="M8 5v14l11-7z" />
              </svg>
            </span>
          </button>
          <a
            href={youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute bottom-2 right-2 rounded-full bg-bg/80 px-2.5 py-1 text-xs font-medium text-ink backdrop-blur transition-colors hover:bg-bg"
          >
            Auf YouTube öffnen ↗
          </a>
        </>
      )}
    </div>
  );
}
