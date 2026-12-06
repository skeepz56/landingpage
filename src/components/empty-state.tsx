import type { ReactNode } from "react";

/** Pseudo-Rauschen mit fester Formel: gleiche Linie auf Server und Client, keine Hydration-Abweichung. */
const noise = (i: number) => {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};
const COLD_LINE = Array.from({ length: 101 }, (_, i) => `${i ? "L" : "M"}${i * 4} ${(20 + (noise(i) - 0.5) * 2.4).toFixed(1)}`).join("");

/** Kalte, flache Wellenlinie: hier läuft nichts. Statisch, kein Dauerlauf. */
function ColdLine() {
  return (
    <svg viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true" className="cold-line mt-4 h-10 w-full">
      <path d={COLD_LINE} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function EmptyState({ title, description, children, cold }: { title: string; description: string; children?: ReactNode; /** Leerzustand mit kalter, eisblauer Wellenlinie und Leuchtschrift */ cold?: boolean }) {
  return (
    <div className="panel p-8">
      {cold ? (
        <h2 className="thermal thermal-ice text-[clamp(1.75rem,7vw,3rem)] uppercase">{title}</h2>
      ) : (
        <h2 className="text-xl">{title}</h2>
      )}
      {cold ? <ColdLine /> : null}
      <p className="mt-2 max-w-prose text-muted">{description}</p>
      {children}
    </div>
  );
}
