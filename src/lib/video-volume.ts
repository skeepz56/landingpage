/** Hilfen für die Lautstärke-Leiste unter YouTube-Embeds (Protokoll: Prozent 0-100, Stumm-Flag). */

/** Lautstärke 0-1 als ganze Prozent für `setVolume`. */
export const toPercent = (volume: number) => Math.min(100, Math.max(0, Math.round(volume * 100)));

/** Prozent aus dem Player als Lautstärke 0-1. */
export const fromPercent = (percent: number) => Math.min(1, Math.max(0, percent / 100));

/** Weicht der gemeldete Wert um mehr als 1 Prozent vom zuletzt Gesendeten ab? (Echo-Schutz gegen Rundung) */
export const differs = (reported: number, sent: number | undefined) => sent === undefined || Math.abs(reported - sent) > 1;
