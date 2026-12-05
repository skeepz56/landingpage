"use client";

import { useSyncExternalStore } from "react";
import { reactive } from "@/lib/reactive";
import { texte } from "@/content/texte";

export const useReactive = () => useSyncExternalStore(reactive.subscribe, reactive.enabled, () => false);

export function ReactiveToggle() {
  const on = useReactive();
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={reactive.toggle}
      className="reactive-toggle"
      title="Die Seite reagiert auf den laufenden WIP-Track"
    >
      <span aria-hidden="true" className="reactive-bars">
        <i />
        <i />
        <i />
      </span>
      <span className="max-[400px]:sr-only">{texte.menue.reaktiv}</span>
    </button>
  );
}
