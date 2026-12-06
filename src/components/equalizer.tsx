const bars = [40, 72, 55, 90, 64, 100, 48, 82, 60, 95, 38, 70];

/** Balken, die nur bei echter Wiedergabe (`on`) wackeln; sonst stehen sie niedrig und still. */
export function Equalizer({ on, className, count = bars.length }: { on: boolean; className: string; count?: number }) {
  return (
    <div aria-hidden="true" data-on={on || undefined} className={`eq flex shrink-0 items-stretch gap-0.5 text-accent-2 ${className}`}>
      {bars.slice(0, count).map((h, i) => (
        <span key={i} style={{ marginTop: `${(100 - h) * 0.2}%`, animationDelay: `${i * -0.23}s` }} />
      ))}
    </div>
  );
}
