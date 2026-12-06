"use client";

import { useEffect } from "react";
import { usePlayerSnapshot } from "@/components/player-provider";
import { useVideo } from "@/lib/playback";
import { siteConfig } from "@/config/site";

/** Tab-Titel während der Wiedergabe: "▶ Titel · skeepz"; danach steht wieder der Originaltitel da. */
export function TabTitle() {
  const { track, playing } = usePlayerSnapshot();
  const video = useVideo();
  const label = video?.playing ? video.title : playing ? track?.title : undefined;

  useEffect(() => {
    if (!label) return;
    const mine = `▶ ${label} · ${siteConfig.name}`;
    let original = document.title;
    document.title = mine;
    // Seitenwechsel setzen einen neuen Titel; der wird neuer Originaltitel, der Tab zeigt weiter ▶.
    const observer = new MutationObserver(() => {
      if (document.title === mine) return;
      original = document.title;
      document.title = mine;
    });
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => {
      observer.disconnect();
      document.title = original;
    };
  }, [label]);

  return null;
}
