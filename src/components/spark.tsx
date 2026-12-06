import { useId } from "react";

const W = 60;
const H = 16;
const HEAT = ["#a8a6ff", "#72f2f2", "#d2ff5a", "#ffa87a"];

/** Mini-Waveform (60×16) aus den vorab heruntergerechneten Peak-Werten; beim Hover oder in der aktiven Zeile im Wärmeverlauf. */
export function Spark({ values }: { values: number[] }) {
  const gradient = `spark-${useId().replace(/\W/g, "")}`;
  const n = values.length;
  if (n < 2) return null;
  const mid = H / 2;
  const x = (i: number) => ((i / (n - 1)) * W).toFixed(1);
  const amp = (v: number) => Math.max(0.6, (v / 255) * (mid - 0.5));
  const top = values.map((v, i) => `${i ? "L" : "M"}${x(i)} ${(mid - amp(v)).toFixed(1)}`).join("");
  const bottom = values
    .map((v, i) => `L${x(n - 1 - i)} ${(mid + amp(values[n - 1 - i])).toFixed(1)}`)
    .join("");
  const d = `${top}${bottom}Z`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true" className="spark hidden shrink-0 min-[26rem]:block">
      <defs>
        <linearGradient id={gradient} x1="0" x2="1" y1="0" y2="0">
          {HEAT.map((c, i) => (
            <stop key={c} offset={i / (HEAT.length - 1)} stopColor={c} />
          ))}
        </linearGradient>
      </defs>
      <path d={d} fill="currentColor" />
      <path d={d} fill={`url(#${gradient})`} className="spark-heat" />
    </svg>
  );
}
