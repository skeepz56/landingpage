/** Animationsschleife, die nur läuft, solange das Element im Bild und der Tab sichtbar ist. */
export function visibleLoop(element: Element, frame: (now: number) => void): () => void {
  let id = 0;
  let seen = false;
  const tick = (now: number) => {
    id = requestAnimationFrame(tick);
    frame(now);
  };
  const sync = () => {
    const run = seen && !document.hidden;
    if (run && !id) id = requestAnimationFrame(tick);
    else if (!run && id) {
      cancelAnimationFrame(id);
      id = 0;
    }
  };
  const observer = new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    sync();
  });
  observer.observe(element);
  document.addEventListener("visibilitychange", sync);
  return () => {
    observer.disconnect();
    document.removeEventListener("visibilitychange", sync);
    cancelAnimationFrame(id);
    id = 0;
  };
}
