"use client";

import { VolumeIcon } from "@/components/icons";
import { sound, tick, useSoundOn } from "@/lib/sound";
import { texte } from "@/content/texte";

/** Opt-in für Klick-Töne (Standard aus), neben dem Effekte-Schalter. */
export function SoundToggle() {
  const on = useSoundOn();
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => {
        sound.setEnabled(!on);
        if (!on) tick(); // Rückmeldung beim Einschalten
      }}
      className="foot-toggle sound-toggle"
      title={texte.effekte.tonTitel}
    >
      <VolumeIcon level={on ? 1 : 0} className="size-3.5" />
      <span>{texte.effekte.ton}</span>
    </button>
  );
}
