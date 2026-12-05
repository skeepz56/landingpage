/**
 * TEMPO DER BEATS für den React-Modus bei YouTube-Videos.
 *
 * YouTube gibt den Ton nicht an die Seite weiter. Deshalb pulsiert sie im Takt dieses Tempos,
 * gerechnet ab Sekunde 0 des Videos. Trag hier die BPM ein; 0 = Standardwert.
 */
export const bpm = {
  standard: 90,
  videos: {

  } as Record<string, number>,
};
