/** Gemeinsame Werte für die erzeugten Vorschaubilder (Link-Vorschau). */
export const ogSize = { width: 1200, height: 630 };
export const ogGlow = "0 0 6px #bff6ff, 0 0 24px #5fe8ff, 0 0 52px #6dff5a, 0 0 96px #ff6a5a";
export const ogBackground = "radial-gradient(circle at 100% 0%, #5b46c9 0%, #0e0c10 55%)";

/** Lädt ein Bild und gibt es als Data-URL zurück; null, wenn es nicht erreichbar ist. */
export async function fetchImageDataUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    const type = res.headers.get("content-type") ?? "image/jpeg";
    const bytes = Buffer.from(await res.arrayBuffer()).toString("base64");
    return `data:${type};base64,${bytes}`;
  } catch {
    return null;
  }
}
