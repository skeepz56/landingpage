"use client";

import { useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { CloseIcon } from "@/components/icons";
import { PLAYER_SHORTCUTS, WIP_PLAY_EVENT } from "@/components/player-provider";
import { texte } from "@/content/texte";
import { playback } from "@/lib/playback";
import { keyIsFree, shortcuts, useShortcutsOn } from "@/lib/shortcuts";

const OPEN_EVENT = "skeepz:kuerzel-offen";
const t = texte.kuerzel;
const keyName = (key: string) => t.tasten[key] ?? key.toUpperCase();

/** Seiten-Kürzel; die Player-Kürzel kommen aus `PLAYER_SHORTCUTS` (player-provider). */
const PAGE_SHORTCUTS = [
  { action: "hilfe", keys: ["?"] },
  { action: "suche", keys: ["/"] },
  { action: "beat", keys: ["J", "L"] },
] as const;

/** Knopf im Footer: öffnet die Übersicht auch ohne Tastatur und ist der Weg, die Seiten-Kürzel wieder einzuschalten. */
export function ShortcutsButton() {
  return (
    <button
      type="button"
      className="foot-toggle"
      aria-haspopup="dialog"
      onClick={() => {
        // Nie ein Dialog über einem laufenden YouTube-Video: erst anhalten (das Video lauscht auf dieses Ereignis).
        if (playback.get()?.playing) window.dispatchEvent(new Event(WIP_PLAY_EVENT));
        window.dispatchEvent(new Event(OPEN_EVENT));
      }}
    >
      {t.knopf}
    </button>
  );
}

function Keys({ keys, join }: { keys: readonly string[]; join: string }) {
  return (
    <span className="flex flex-wrap items-center gap-1">
      {keys.map((key, i) => (
        <span key={key} className="flex items-center gap-1">
          {i > 0 ? <span className="text-muted">{join}</span> : null}
          <kbd className="kbd">{keyName(key)}</kbd>
        </span>
      ))}
    </span>
  );
}

function Group({ title, rows, note }: { title: string; rows: readonly { action: string; keys: readonly string[] }[]; note?: string }) {
  return (
    <section className="mt-5">
      <h3 className="font-display text-sm uppercase">{title}</h3>
      {note ? <p className="mt-1 text-sm text-muted">{note}</p> : null}
      <dl className="mt-2 divide-y divide-line">
        {rows.map((row) => (
          <div key={row.action} className="flex items-center justify-between gap-4 py-2">
            <dt className="min-w-0 text-sm">{t.aktionen[row.action as keyof typeof t.aktionen]}</dt>
            <dd>
              <Keys keys={row.keys} join="/" />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/**
 * Kleines Dialog-Overlay im Tape-Stil mit allen Kürzeln. `?` öffnet es (nicht beim Tippen); Esc schließt, der Fokus
 * bleibt im Dialog (natives showModal plus Tab-Falle) und kehrt danach zurück. Native <dialog> trägt role=dialog.
 */
export function ShortcutsDialog() {
  const dialog = useRef<HTMLDialogElement>(null);
  const on = useShortcutsOn();

  useEffect(() => {
    const open = () => {
      if (dialog.current && !dialog.current.open) dialog.current.showModal();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "?" || !shortcuts.enabled() || !keyIsFree(e)) return;
      // Über einem laufenden Video liegt nie ein Overlay.
      if (playback.get()?.playing) return;
      e.preventDefault();
      open();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_EVENT, open);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_EVENT, open);
    };
  }, []);

  /** Tab bleibt im Dialog. */
  const trap = (e: ReactKeyboardEvent<HTMLDialogElement>) => {
    if (e.key !== "Tab") return;
    const items = [...e.currentTarget.querySelectorAll<HTMLElement>("button, input, [href], [tabindex]:not([tabindex='-1'])")];
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="kuerzel-titel"
      className="kbd-dialog"
      onKeyDown={trap}
      // Klick auf den Hintergrund schließt.
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
    >
      <div className="kbd-tape" aria-hidden="true" />
      <div className="flex items-start justify-between gap-4">
        <h2 id="kuerzel-titel" className="text-2xl">
          {t.titel}
        </h2>
        <button type="button" autoFocus className="ctl shrink-0" aria-label={t.schliessen} onClick={() => dialog.current?.close()}>
          <CloseIcon />
        </button>
      </div>
      <Group title={t.seite} rows={PAGE_SHORTCUTS} />
      <Group title={t.player} rows={PLAYER_SHORTCUTS} note={t.playerHinweis} />
      <label className="switch mt-5">
        <input
          type="checkbox"
          role="switch"
          checked={on}
          onChange={(e) => shortcuts.setEnabled(e.target.checked)}
          className="switch-input"
        />
        <span aria-hidden="true" className="switch-track" />
        {t.aktiv}
      </label>
    </dialog>
  );
}
