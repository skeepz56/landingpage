"use client";

import { useSyncExternalStore } from "react";
import { Equalizer } from "@/components/equalizer";
import { reactive } from "@/lib/reactive";
import { useVideo } from "@/lib/playback";
import { texte } from "@/content/texte";

/** Erklärt den React-Schalter, wenn er beim Abspielen von selbst angegangen ist. */
export function ReactHint() {
  const show = useSyncExternalStore(reactive.subscribe, reactive.hint, () => false);
  return show ? <p className="mt-1 text-xs text-muted">{texte.effekte.reaktHinweis}</p> : null;
}

/** Statuszeile unter einem gestarteten Video; liegt nie über dem Player. */
export function NowPlaying({ videoId }: { videoId: string }) {
  const video = useVideo();
  if (video?.id !== videoId) return null;
  const label = video.playing ? texte.video.laeuft : video.playing === false ? texte.video.pausiert : texte.video.gewaehlt;
  return (
    <div className="mt-2">
      <div className="flex items-center gap-2 text-sm font-bold text-accent-2">
        <Equalizer on={!!video.playing} count={5} className="h-4 w-6" />
        <p role="status">{label}</p>
      </div>
      <ReactHint />
    </div>
  );
}

/** Der große Equalizer am neuesten Beat. */
export function VideoEqualizer({ videoId, className }: { videoId: string; className: string }) {
  const video = useVideo();
  return <Equalizer on={video?.id === videoId && !!video.playing} className={className} />;
}
