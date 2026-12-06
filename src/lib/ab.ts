/**
 * Reine Logik für den A/B-Vergleich zweier Versionen (kein Web-Audio-Routing, nur zwei <audio>-Elemente:
 * iOS hält Hintergrundaudio nur bei normalen Medienelementen am Leben).
 */
/** Länge der Überblendung beim Umschalten; zu kurz zum Hören einer Lücke, lang genug gegen Knacken. */
export const AB_FADE_MS = 10;
/** Weicht das inaktive Element weiter als das von der Zeit des aktiven ab, wird es nachgezogen. */
export const AB_RESYNC_S = 0.05;
/** Stärkste Absenkung bei der Lautheitsangleichung (−20 dB); mehr würde nur auf kaputte Werte hindeuten. */
export const AB_MIN_GAIN = 0.1;

export type AbSide = "a" | "b";

const valid = (v: number | undefined): v is number => typeof v === "number" && Number.isFinite(v) && v > 0;

/**
 * Lautstärke-Faktoren (0,1–1), die beide Versionen auf die leisere (RMS) angleichen. Es wird nur abgesenkt, nie
 * angehoben (volume kennt kein Über-1). null, wenn von einer der Versionen die Lautheit fehlt (ältere Uploads).
 */
export function loudnessGains(a: number | undefined, b: number | undefined): { a: number; b: number } | null {
  if (!valid(a) || !valid(b)) return null;
  const ref = Math.min(a, b);
  const gain = (x: number) => Math.min(1, Math.max(AB_MIN_GAIN, ref / x));
  return { a: gain(a), b: gain(b) };
}

/** Das inaktive Element muss nachgezogen werden. */
export const needsResync = (master: number, other: number, tolerance = AB_RESYNC_S): boolean => Math.abs(master - other) > tolerance;

/**
 * Lautstärken während des Umschaltens: `progress` 0 = nur `from` hörbar, 1 = nur `to`. `level` ist die Player-Lautstärke,
 * `gains` die Lautheitsangleichung (oder null = aus).
 */
export function fadeVolumes(level: number, gains: { a: number; b: number } | null, from: AbSide, to: AbSide, progress: number): Record<AbSide, number> {
  const p = Math.min(1, Math.max(0, progress));
  const g = (side: AbSide) => level * (gains?.[side] ?? 1);
  return from === to ? { a: 0, b: 0, [to]: g(to) } as Record<AbSide, number> : ({ [from]: g(from) * (1 - p), [to]: g(to) * p } as Record<AbSide, number>);
}
