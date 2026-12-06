import { factsLine } from "@/lib/beat-facts";
import type { Beat } from "@/lib/types";

/** Tempo, Tonart und Stimmungen dezent in Mono; nichts, wenn nichts gepflegt ist. */
export function BeatFacts({ beat, className = "" }: { beat: Pick<Beat, "bpm" | "musicalKey" | "moods">; className?: string }) {
  const line = factsLine(beat);
  return line ? <p className={`break-words font-mono text-xs text-muted ${className}`}>{line}</p> : null;
}
