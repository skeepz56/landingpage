"use client";

import { useEffect, useRef } from "react";
import { StarIcon } from "@/components/icons";
import { effects } from "@/lib/effects";
import { visibleLoop } from "@/lib/loop";

/** Schräge Bänder mit Beat-Namen; Tempo und Richtung folgen dem Scrollen. Reine Zierde. */
export function Tapes({ names }: { names: string[] }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const rows = [...el.querySelectorAll<HTMLElement>(".tape-run")].map((run, i) => ({ run, x: -i * 200, dir: i % 2 ? 1 : -1, third: 0 }));
    // Breite nur bei Größenänderung messen, nicht pro Frame.
    const measure = () => rows.forEach((row) => (row.third = row.run.offsetWidth / 3));
    measure();
    const observer = new ResizeObserver(measure);
    rows.forEach((row) => observer.observe(row.run));
    let lastScroll = window.scrollY;
    let last = 0;
    let speed = 0;
    let sign = 1;
    // Hover über einem Band: Tempo sinkt auf ca. 20 %, der Name unter dem Zeiger leuchtet als Thermal-Outline.
    let hover = false;
    let slow = 1;
    let probe = 0;
    let at = { x: 0, y: 0 };
    let hot: HTMLElement | null = null;
    const setHot = (target: Element | null) => {
      const name = target?.closest<HTMLElement>(".tape-name") ?? null;
      if (name === hot) return;
      hot?.removeAttribute("data-hot");
      name?.setAttribute("data-hot", "");
      hot = name;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      hover = !!(e.target as Element).closest(".tape");
      at = { x: e.clientX, y: e.clientY };
      setHot(hover ? (e.target as Element) : null);
    };
    const onLeave = () => {
      hover = false;
      setHot(null);
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    const stop = visibleLoop(el, (now) => {
      const step = Math.min(3, (now - last) / 16.7);
      last = now;
      const moved = window.scrollY - lastScroll;
      lastScroll = window.scrollY;
      if (moved) sign = Math.sign(moved);
      // Das Band läuft unter dem stehenden Zeiger weiter: Name alle ~90 ms neu bestimmen (kein Rendern, nur ein Attribut).
      if (hover && now - probe > 90) {
        probe = now;
        setHot(document.elementFromPoint(at.x, at.y));
      }
      slow += ((hover ? 0.2 : 1) - slow) * 0.12;
      speed += (Math.min(Math.abs(moved), 60) - speed) * 0.08;
      if (effects.still()) return;
      for (const row of rows) {
        const third = row.third;
        if (!third) continue;
        row.x += row.dir * sign * (0.5 + speed * 0.45) * step * slow;
        row.x = ((row.x % third) - third) % third;
        row.run.style.transform = `translateX(${row.x}px)`;
      }
    });
    return () => {
      stop();
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      hot?.removeAttribute("data-hot");
      observer.disconnect();
    };
  }, []);

  if (!names.length) return null;
  // Das Band ist 150 % breit; jede Kopie muss mindestens halb so breit sein, damit nie eine Lücke entsteht.
  const filled = Array.from({ length: Math.max(names.length, 36) }, (_, i) => names[i % names.length]);

  return (
    <div ref={root} aria-hidden="true" className="tapes">
      {[0, 5].map((offset) => (
        <div key={offset} className="tape">
          <div className="tape-run">
            {[0, 1, 2].map((copy) => (
              <span key={copy}>
                {filled.map((_, i) => (
                  <span key={i} className="tape-name">
                    {filled[(i + offset) % filled.length]}
                    <StarIcon className="tape-star" />
                  </span>
                ))}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
