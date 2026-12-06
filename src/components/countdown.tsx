"use client";

import { useEffect, useState } from "react";
import { formatCountdown } from "@/lib/upcoming";

/** Zählt sekündlich herunter. Der Server liefert den Starttext mit, der Client aktualisiert nur diese Zahl. */
export function Countdown({ target, initial, className }: { target: string; initial: string; className?: string }) {
  const [text, setText] = useState(initial);
  useEffect(() => {
    const at = Date.parse(target);
    const id = window.setInterval(() => setText(formatCountdown(at - Date.now())), 1000);
    return () => window.clearInterval(id);
  }, [target]);
  // role="timer" meldet nichts laufend an Screenreader; die Zahl ist reine Anzeige.
  return (
    <time dateTime={target} role="timer" className={className}>
      {text}
    </time>
  );
}
