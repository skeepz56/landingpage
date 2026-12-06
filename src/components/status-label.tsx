import { texte } from "@/content/texte";
import type { WipStatus } from "@/lib/wip-format";

/** Kleines Label mit dem Arbeitsstand eines Tracks (Text, nie nur Farbe). */
export function StatusLabel({ status }: { status: WipStatus }) {
  return (
    <span
      className={`inline-block shrink-0 rounded-sm border px-1.5 font-mono text-[0.7rem] leading-5 ${status === "released" ? "border-accent-3 text-accent-3" : "border-line-strong text-muted"}`}
    >
      {texte.stash.status[status]}
    </span>
  );
}
