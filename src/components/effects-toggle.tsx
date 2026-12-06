"use client";

import { useEffect } from "react";
import { effects, usePaused } from "@/lib/effects";
import { PauseIcon, PlayIcon } from "@/components/icons";
import { texte } from "@/content/texte";
import { tick } from "@/lib/sound";

/** Hält alle Dauerbewegung an (Lichtfeld, Wärmetitel, Bänder, Equalizer). Wird gemerkt. */
export function EffectsToggle() {
  const paused = usePaused();

  useEffect(() => {
    document.documentElement.toggleAttribute("data-still", paused);
  }, [paused]);

  const label = paused ? texte.effekte.fortsetzen : texte.effekte.anhalten;
  return (
    <button type="button" onClick={() => {
        effects.setPaused(!paused);
        tick();
      }}
      className="foot-toggle effects-toggle" aria-label={label} title={label}>
      {paused ? <PlayIcon className="size-3.5" /> : <PauseIcon className="size-3.5" />}
      <span>{texte.effekte.name}</span>
    </button>
  );
}
