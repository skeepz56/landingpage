/**
 * TEMPO DER BEATS für den React-Modus bei YouTube-Videos.
 *
 * YouTube gibt den Ton nicht an die Seite weiter. Deshalb pulsiert sie im Takt dieses Tempos,
 * gerechnet ab Sekunde 0 des Videos. Trag hier die BPM ein; 0 = unbekannt (dann gilt das Standardtempo
 * 140 BPM mit etwas weicherem Anschlag). Stimmt das Tempo, sitzt der Puls auf dem Beat.
 */
export const bpm = {
  videos: {
    "zqmq-A7jj2w": 0, // BLISS
    "bveP64_Fbmo": 0, // CYPHER
    "aC31UrFwCQ0": 0, // FREEDOM
    "xq07S6fTAM0": 0, // ROGUE
    "UwzMgC1UMjA": 0, // VORTEX
    "Q1QNlgmLAmw": 0, // DEAL
    "2qlnK6J39X8": 0, // Out on all major platforms on July 18th 2023! Hope you enjoy.
    "E6COy03apYQ": 0, // Skeepz - Nebula
    "_sZ3IRgnCmg": 0, // BLURRED
    "GNLq0UKJnXY": 0, // FALLING
    "3Id4QIZiJWM": 0, // SORROW
    "6F8QAU9Spjc": 0, // WITHOUT YOU
    "yU8i975vy6I": 0, // JADED
    "YUzJPbheECY": 0, // RETURN
    "AkZFIbqylDI": 0, // Losing
  } as Record<string, number>,
};
