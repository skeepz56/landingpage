import type { ListenMark } from "@/lib/stats-marks";

/** Meldet Start oder Meilenstein anonym an den Hörzähler. Fehler werden verschluckt. */
export function sendListen(slug: string, k: string | undefined, m: ListenMark, t?: string): void {
  try {
    const body = JSON.stringify({ slug, k, t, m });
    const url = "/api/stash/listen";
    if (navigator.sendBeacon?.(url, new Blob([body], { type: "application/json" }))) return;
    void fetch(url, { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } }).catch(() => {});
  } catch {
    /* Zähler ist nebensächlich */
  }
}
