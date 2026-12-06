/**
 * INHALTE FÜR /about.
 *
 * Alle Felder sind absichtlich leer: ich kenne die Inhalte nicht und erfinde nichts. Die Seite blendet jeden Abschnitt
 * aus, der leer ist. Sobald hier irgendetwas steht, erscheint „About“ auch in der Navigation.
 * Platzhalter sind mit [NEEDS INPUT] markiert; Zeile ohne // übernehmen und mit echtem Inhalt füllen.
 */
export interface GearEntry {
  name: string;
  text?: string;
}
export interface StepEntry {
  titel: string;
  text: string;
}

export const about: {
  portraet: string;
  gear: GearEntry[];
  entstehung: StepEntry[];
} = {
  /** [NEEDS INPUT] Kurzporträt, 2 bis 4 Sätze. Leerzeile = neuer Absatz. */
  portraet: "",

  /**
   * [NEEDS INPUT] Setup und Gear, eine Karte je Eintrag. Beispiel-Format:
   *   { name: "Name des Geräts oder der Software", text: "Optional ein Satz dazu." },
   */
  gear: [],

  /**
   * [NEEDS INPUT] „Wie ein Beat entsteht“, Schritte in Reihenfolge. Beispiel-Format:
   *   { titel: "Schritt 1", text: "Was dabei passiert." },
   */
  entstehung: [],
};

export const hasAboutContent = () => !!(about.portraet.trim() || about.gear.length || about.entstehung.length);
