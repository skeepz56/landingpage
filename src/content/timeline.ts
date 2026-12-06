/**
 * HANDEINTRÄGE FÜR /story.
 *
 * Die Story baut sich aus den Beats von selbst auf (Jahre, erster Beat, 50./100./150. Beat). Hier kommen Ereignisse dazu,
 * die nicht aus den Daten hervorgehen. NUR ECHTE EREIGNISSE eintragen; nichts erfinden.
 *
 * Beispiel-Format (Zeile ohne // übernehmen, Komma am Ende nicht vergessen):
 *   { datum: "2024-05-01", titel: "Erster Auftritt", text: "Optional ein Satz dazu." },
 *
 * datum: JJJJ-MM-TT, titel: kurz, text: optional.
 */
export interface TimelineEntry {
  datum: string;
  titel: string;
  text?: string;
}

export const timeline: TimelineEntry[] = [];
