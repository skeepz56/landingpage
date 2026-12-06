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
      title={texte.effekte.reaktTitel}
    >
      <span aria-hidden="true" className="reactive-bars">
        <i />
        <i />
        <i />
      </span>
      <span>{texte.menue.reaktiv}</span>
    </button>
  );
}
