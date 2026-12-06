"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { keyIsFree, shortcuts } from "@/lib/shortcuts";

/**
 * Beat-Detailseite: J springt zum vorherigen, L zum nächsten Beat (wie in der Liste, neueste zuerst);
 * auf Touch genügt horizontales Wischen. Die sichtbaren Links darunter bleiben die Alternative ohne Tastatur und Geste.
 * Rendert nichts.
 */
export function BeatPager({ prev, next }: { prev?: string; next?: string }) {
  const router = useRouter();

  useEffect(() => {
    const go = (slug?: string) => {
      if (slug) router.push(`/beats/${slug}`);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.shiftKey || !shortcuts.enabled() || !keyIsFree(e)) return;
      const key = e.key.toLowerCase();
      if (key === "j") go(prev);
      else if (key === "l") go(next);
    };

    let start: { x: number; y: number } | null = null;
    const onStart = (e: TouchEvent) => {
      const touch = e.touches[0];
      const target = e.target as Element;
      // Nur ein Finger, nicht am Rand (System-Wischgeste), nicht im Player oder in Eingabefeldern, nicht beim Zoomen.
      if (
        e.touches.length !== 1 ||
        touch.clientX < 24 ||
        touch.clientX > window.innerWidth - 24 ||
        (window.visualViewport?.scale ?? 1) > 1.05 ||
        target.closest?.("input, select, textarea, iframe, .player, [role=slider]")
      ) {
        start = null;
        return;
      }
      start = { x: touch.clientX, y: touch.clientY };
    };
    const onEnd = (e: TouchEvent) => {
      if (!start || document.querySelector("dialog[open]")) return;
      const dx = e.changedTouches[0].clientX - start.x;
      const dy = e.changedTouches[0].clientY - start.y;
      start = null;
      if (Math.abs(dx) < 80 || Math.abs(dx) < Math.abs(dy) * 2) return;
      go(dx < 0 ? next : prev);
    };

    window.addEventListener("keydown", onKey);
    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchend", onEnd, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchend", onEnd);
    };
  }, [prev, next, router]);

  return null;
}
