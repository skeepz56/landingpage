/**
 * Seitenweite Einzeltasten-Kürzel (? für die Übersicht, J/L auf der Beat-Detailseite).
 * WCAG 2.1.4: Sie lassen sich abschalten (Schalter im Footer und im Kürzel-Dialog), gespeichert wird im Browser.
 * Die Player-Kürzel (K, M, Pfeile …) gelten nur mit Fokus im Player und stehen nicht hier.
 */
import { useSyncExternalStore } from "react";

const KEY = "skeepz:kuerzel";
const listeners = new Set<() => void>();
let on: boolean | undefined;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

function isOn(): boolean {
  if (on === undefined) {
    try {
      on = window.localStorage.getItem(KEY) !== "0";
    } catch {
      on = true;
    }
  }
  return on;
}

function setOn(next: boolean) {
  on = next;
  try {
    window.localStorage.setItem(KEY, next ? "1" : "0");
  } catch {
    /* Speicher blockiert */
  }
  listeners.forEach((l) => l());
}

export const shortcuts = { subscribe, enabled: isOn, setEnabled: setOn };
export const useShortcutsOn = () => useSyncExternalStore(subscribe, isOn, () => true);

/** Beim Tippen, in Auswahlfeldern und bei offenem Dialog gehört die Taste nicht der Seite. */
export function keyIsFree(e: KeyboardEvent): boolean {
  if (e.defaultPrevented || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return false;
  const target = e.target as Element | null;
  if (target?.closest?.("input, textarea, select, [contenteditable]:not([contenteditable=false])")) return false;
  return !document.querySelector("dialog[open]");
}
