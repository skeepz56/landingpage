"use client";

import { useEffect, useRef, useState } from "react";
import { ShareIcon } from "@/components/icons";

export function ShareButton({ url, title }: { url: string; title: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setState("copied");
    } catch (error) {
      if ((error as Error).name === "AbortError") return;
      setState("failed");
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 3000);
  }

  return (
    <>
      <button type="button" onClick={share} className="btn btn-ghost btn-sm">
        <ShareIcon /> {state === "copied" ? "Link kopiert" : "Teilen"}
      </button>
      <span role="status" className="text-sm text-muted">
        {state === "failed" ? `Kopieren nicht möglich: ${url}` : <span className="sr-only">{state === "copied" ? "Link kopiert" : ""}</span>}
      </span>
    </>
  );
}
