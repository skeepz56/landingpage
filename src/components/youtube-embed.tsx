"use client";

import Image from "next/image";
import { useState } from "react";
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

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-surface">
      {playing ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`}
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
          <span className="absolute bottom-3 left-3 grid size-12 place-items-center rounded-full bg-accent-2 text-bg">
            <PlayIcon className="ml-0.5 size-5" />
          </span>
        </button>
      )}
    </div>
  );
}
