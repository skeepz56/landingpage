/**
 * HANDARBEIT AN DER BEAT-LISTE.
 *
 * Shorts (bis 60 Sekunden oder mit #shorts), Remixe, Edits, Remakes und Sample Packs
 * fliegen automatisch raus. Was trotzdem durchrutscht oder falsch benannt ist, kommt hier rein.
 *
 * Die Video-ID steht in der YouTube-Adresse hinter "watch?v=" (11 Zeichen).
 */
export const beatsAuswahl: {
  ausgeschlossen: string[];
  namen: Record<string, string>;
  korrekturen: Record<string, string>;
} = {
  /** Diese Videos nie anzeigen. Eine ID pro Zeile, in Anführungszeichen, mit Komma. */
  ausgeschlossen: [
    "2qlnK6J39X8", // Short: "Out on all major platforms on July 18th 2023! ..."
  ],

  /** Großer Name auf der Seite, falls er nicht richtig erkannt wird. Beispiel: "E6COy03apYQ": "Nebula", */
  namen: {},

  /** Tippfehler im erkannten Namen korrigieren, ohne die Video-ID zu kennen (Groß-/Kleinschreibung egal). */
  korrekturen: {
    WAMRTH: "WARMTH",
  },
};
