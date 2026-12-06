import Image from "next/image";
import Link from "next/link";
import { ViewTransition } from "react";
import { ArrowIcon } from "@/components/icons";

interface Props {
  id: string;
  slug: string;
  name: string;
  thumbnail: string;
  label: string;
  dir: "prev" | "next";
}

/**
 * Nachbar-Beat auf der Detailseite: kleines Cover, Name, Pfeil in Richtung. Cover und Name wandern beim Klick
 * wie in der Liste per View Transition auf die neue Seite; beim Darüberfahren läuft ein Foil-Glanz (nie über dem Cover).
 */
export function BeatNeighbour({ id, slug, name, thumbnail, label, dir }: Props) {
  return (
    // prefetch: Nur vorgeladene Seiten können Cover und Name überblenden.
    <Link href={`/beats/${slug}`} prefetch className={`neighbour group ${dir === "next" ? "flex-row-reverse text-right" : ""}`} data-dir={dir}>
      <ArrowIcon className={`neighbour-arrow size-5 shrink-0 text-accent-2 ${dir === "prev" ? "-scale-x-100" : ""}`} />
      <ViewTransition name={`beat-cover-${id}`} share="morph" default="none">
        <div className="relative aspect-video w-24 shrink-0 overflow-hidden rounded-md bg-surface sm:w-32">
          <Image src={thumbnail} unoptimized={thumbnail.startsWith("https://i.ytimg.com/")} alt="" fill sizes="128px" className="object-cover" />
        </div>
      </ViewTransition>
      <span className="min-w-0 flex-1">
        <ViewTransition name={`beat-name-${id}`} share="morph" default="none">
          <span className="inline-block max-w-full break-words font-display text-xl leading-tight group-hover:text-accent-2">{name}</span>
        </ViewTransition>
        <span className="block text-sm text-muted">{label}</span>
      </span>
    </Link>
  );
}
