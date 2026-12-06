"use client";

import { useSyncExternalStore } from "react";
import { reactive } from "@/lib/reactive";
import { texte } from "@/content/texte";
import { tick } from "@/lib/sound";

export const useReactive = () => useSyncExternalStore(reactive.subscribe, reactive.enabled, () => false);

/** Kleiner, runder Schalter nur mit den Balken; die Beschriftung steht im aria-label. */
export function ReactiveToggle() {
  const on = useReactive();
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={texte.menue.reaktiv}
      onClick={() => {
        reactive.toggle();
        tick();
      }}
      className="reactive-toggle"
      title={texte.effekte.reaktTitel}
    >
      <span aria-hidden="true" className="reactive-bars">
        <i />
        <i />
        <i />
      </span>
    </button>
  );
}
