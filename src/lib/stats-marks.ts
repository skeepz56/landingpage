/** Von Client und Server genutzt (kein Node-Code). */
export const LISTEN_MARKS = ["start", "25", "50", "75", "100"] as const;
export type ListenMark = (typeof LISTEN_MARKS)[number];

export interface Stat {
  plays: number;
  p25: number;
  p50: number;
  p75: number;
  p100: number;
  last: string | null;
}
