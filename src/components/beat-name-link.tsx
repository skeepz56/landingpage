import Link from "next/link";
import { ViewTransition } from "react";

interface Props {
  id: string;
  slug: string;
  name: string;
  className?: string;
}

/** Name eines Beats als Link zur Detailseite; der Name wandert beim Wechsel mit. */
export function BeatNameLink({ id, slug, name, className }: Props) {
  return (
    // prefetch: Nur vorgeladene Seiten können Cover und Name überblenden.
    <Link href={`/beats/${slug}`} prefetch className={className}>
      <ViewTransition name={`beat-name-${id}`} share="morph" default="none">
        <span className="inline-block max-w-full">{name}</span>
      </ViewTransition>
    </Link>
  );
}
