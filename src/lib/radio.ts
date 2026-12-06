/**
 * Radio: Endloswiedergabe zufälliger Beats. Der Player (ein YouTube-Embed) liegt in der Radio-Leiste;
 * endet ein Video, startet das nächste der gemischten Reihenfolge. Wer woanders startet, beendet das Radio.
 */
import { useSyncExternalStore } from "react";
import { playback } from "@/lib/playback";
import { reactive } from "@/lib/reactive";

export interface RadioItem {
  id: string;
  title: string;
  bpm?: number;
}

/** Fisher-Yates; `random` austauschbar für Tests. */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Neue Reihenfolge, die nicht mit dem zuletzt gespielten Beat beginnt (sofern es mehr als einen gibt). */
export function reshuffle(pool: readonly RadioItem[], lastId?: string, random: () => number = Math.random): RadioItem[] {
  const order = shuffle(pool, random);
  if (order.length > 1 && order[0].id === lastId) [order[0], order[1]] = [order[1], order[0]];
  return order;
}

export interface RadioState {
  active: boolean;
  item: RadioItem | null;
}

const IDLE: RadioState = { active: false, item: null };
let state: RadioState = IDLE;
let pool: RadioItem[] = [];
let queue: RadioItem[] = [];
let position = 0;
let wired = false;
const listeners = new Set<() => void>();

function set(next: RadioState) {
  state = next;
  listeners.forEach((l) => l());
}

function begin(item: RadioItem) {
  set({ active: true, item });
  reactive.autoOn();
  playback.start(item.id, item.title, true);
}

/** Einmalig: Videoende gibt den nächsten Beat; wechselt die Quelle, ist das Radio vorbei. */
function wire() {
  if (wired) return;
  wired = true;
  playback.onEnded((id) => {
    if (state.active && state.item?.id === id) radio.next();
  });
  playback.subscribe(() => {
    if (!state.active) return;
    const now = playback.get();
    if (!now || now.id !== state.item?.id || !now.radio) set(IDLE);
  });
}

export const radio = {
  get: () => state,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
  /** Gemischte Reihenfolge aus `items`; beginnt nicht mit dem Beat, der gerade läuft. */
  start(items: readonly RadioItem[]) {
    if (!items.length) return;
    wire();
    pool = [...items];
    queue = reshuffle(pool, playback.get()?.id);
    position = 0;
    begin(queue[0]);
  },
  next() {
    if (!state.active || !pool.length) return;
    position++;
    if (position >= queue.length) {
      queue = reshuffle(pool, state.item?.id);
      position = 0;
    }
    begin(queue[position]);
  },
  stop() {
    const id = state.item?.id;
    if (!state.active) return;
    set(IDLE);
    if (id) playback.stop(id);
  },
};

export const useRadio = () => useSyncExternalStore(radio.subscribe, radio.get, () => IDLE);
