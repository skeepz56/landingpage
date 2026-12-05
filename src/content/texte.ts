/**
 * ALLE SICHTBAREN TEXTE DER SEITE.
 *
 * Zum Ändern: nur den Text zwischen den Anführungszeichen anpassen, speichern (commit).
 * Vercel baut die Seite dann automatisch neu. Anführungszeichen und Kommas stehen lassen.
 */
export const texte = {
  /** Beschreibung für Suchmaschinen und Link-Vorschauen */
  beschreibung: "skeepz: Beats von YouTube und unfertige Tracks zum Reinhören. Hobbyprojekt.",

  menue: { start: "Start", beats: "Beats", wip: "WIP", reaktiv: "React" },

  start: {
    titelZeile1: "Beats,",
    titelZeile2: "die drücken.",
    intro: "Alles von meinem YouTube-Kanal, plus Skizzen, die noch nicht fertig sind.",
    knopfBeats: "Alle Beats",
    knopfWip: "Work in Progress",
    neuesterBeat: "Neuester Beat",
    ueberschriftBeats: "Frisch vom Kanal",
    ueberschriftWip: "Rohe Skizzen",
    textWip: "Demos und Halbfertiges. Hören, teilen, Feedback schicken.",
    knopfAlleWip: "Alle WIPs",
    wipLeer: "Gerade liegt nichts in der Werkstatt.",
    wipFehler: "Die WIP-Tracks sind gerade nicht erreichbar.",
  },

  beats: {
    titel: "Alle Beats",
    intro: "Neue Uploads vom YouTube-Kanal erscheinen hier automatisch.",
    hinweisFree: "„FREE“ steht so im Titel und ist keine vollständige Lizenzzusage.",
    youtube: "Auf YouTube öffnen",
  },

  wip: {
    titel: "Work in Progress",
    intro: "Unfertige Beats, Skizzen und Demos. Nicht in Suchmaschinen, aber jeder mit Link kann hören.",
    hochladen: "Track hochladen",
    hochladenHinweis: "(nur mit Passwort)",
    leerTitel: "Noch keine Tracks",
    leerText: "Sobald etwas hochgeladen ist, steht es hier.",
    fehlerTitel: "Nicht erreichbar",
    fehlerText: "Die Tracks konnten nicht geladen werden. Bitte die Seite neu laden.",
    einzelHinweis: "Unfertiger Stand. Bitte nicht weiterveröffentlichen, die Rechte bleiben bei skeepz.",
    zurueck: "Alle WIP-Tracks",
    teilen: "Link teilen",
    kopiert: "Link kopiert",
    linkKopieren: "Link kopieren",
    manuell: "Link markieren und kopieren:",
  },

  /** Schwebende Leiste unten, wenn ein WIP-Track läuft */
  miniPlayer: {
    name: "Mini-Player",
    zumTrack: "Zum Track",
    schliessen: "Player schließen",
    fehler: "Audio konnte nicht geladen werden",
  },

  upload: { titel: "Hochladen", intro: "Nur für skeepz. Nach dem Upload bekommst du einen Link zum Verschicken." },

  fusszeile: {
    hinweis: "Privates Hobbyprojekt, nicht kommerziell. Rechte bleiben bei den jeweiligen Rechteinhabern.",
  },

  datenschutz: [
    {
      titel: "Grundsatz",
      text: "Diese Seite setzt keine Tracking-Cookies, nutzt keine Analyse-Werkzeuge und hat kein Formular für Besucher.",
    },
    {
      titel: "YouTube",
      text: "Das YouTube-Video wird erst geladen, wenn du auf Abspielen klickst (youtube-nocookie.com). Ab dann können Daten wie deine IP-Adresse an Google übertragen werden. Vorschaubilder liefert der eigene Server aus.",
    },
    {
      titel: "Einstellungen",
      text: "Lautstärke und der React-Schalter werden nur in deinem Browser gespeichert (localStorage) und nicht übertragen.",
    },
    {
      titel: "Hosting",
      text: "Die Seite und die Audiodateien liegen bei Vercel. Dabei können technisch notwendige Server-Logs verarbeitet werden.",
    },
  ],
};
