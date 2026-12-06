"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon, LinkIcon, ShareIcon } from "@/components/icons";
import { texte } from "@/content/texte";
import { tick } from "@/lib/sound";

/** Fallback für Browser, die die Clipboard-API sperren (z. B. In-App-Browser). */
function copyViaSelection(value: string): boolean {
  const area = document.createElement("textarea");
  area.value = value;
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  const ok = document.execCommand("copy");
  area.remove();
  return ok;
}

async function copy(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    return copyViaSelection(value);
  }
}

/** Kleiner Knopf für die Playlist: kopiert nur den Link, ohne System-Teilen. */
export function CopyLinkButton({ path, title }: { path: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copyLink() {
    const link = new URL(path, window.location.origin).href;
    window.clearTimeout(timer.current);
    if (await copy(link)) {
      tick();
      setCopied(true);
      timer.current = window.setTimeout(() => setCopied(false), 2500);
    } else {
      window.prompt(texte.stash.manuell, link);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={copyLink}
        className="btn-share btn-share-icon mx-2 shrink-0"
        data-copied={copied || undefined}
        aria-label={`${texte.stash.linkKopieren}: ${title}`}
        title={copied ? texte.stash.kopiert : texte.stash.linkKopieren}
      >
        <span>{copied ? <CheckIcon /> : <LinkIcon />}</span>
        {copied ? <span aria-hidden="true" className="tape-note tape-pop">{texte.stash.kopiertTape}</span> : null}
      </button>
      <span role="status" className="sr-only">{copied ? texte.stash.kopiert : ""}</span>
    </>
  );
}

/** `path` statt fester Domain: der Link zeigt immer auf die Seite, auf der man gerade ist. */
export function ShareButton({ path, title }: { path: string; title: string }) {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const [url, setUrl] = useState("");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function share() {
    const link = new URL(path, window.location.origin).href;
    setUrl(link);
    window.clearTimeout(timer.current);
    // System-Teilen nur auf Touch-Geräten; am Desktop ist Kopieren verlässlicher.
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title, url: link });
        return;
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
      }
    }
    if (await copy(link)) {
      tick();
      setState("copied");
      timer.current = window.setTimeout(() => setState("idle"), 2500);
    } else {
      setState("manual");
    }
  }

  return (
    <>
      <button type="button" onClick={share} className="btn-share" data-copied={state === "copied" || undefined}>
        <span>
          <ShareIcon /> {state === "copied" ? texte.stash.kopiert : texte.stash.teilen}
        </span>
        {state === "copied" ? <span aria-hidden="true" className="tape-note tape-pop">{texte.stash.kopiertTape}</span> : null}
      </button>
      <span role="status" className="sr-only">{state === "copied" ? texte.stash.kopiert : ""}</span>
      {state === "manual" ? (
        <label className="block w-full text-sm text-muted">
          {texte.stash.manuell}
          <input readOnly value={url} onFocus={(e) => e.currentTarget.select()} autoFocus className="field mt-1 font-mono text-sm" />
        </label>
      ) : null}
    </>
  );
}
