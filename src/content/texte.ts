/**
 * ALLE SICHTBAREN TEXTE DER SEITE.
 *
 * Zum Ändern: nur den Text zwischen den Anführungszeichen anpassen, speichern (commit).
 * Vercel baut die Seite dann automatisch neu. Anführungszeichen und Kommas stehen lassen.
 */
export const texte = {
  /** Beschreibung für Suchmaschinen und Link-Vorschauen */
  beschreibung: "skeepz: Beats von YouTube und unfertige Tracks zum Reinhören. Hobbyprojekt.",

  menue: { start: "Start", beats: "Beats", wip: "Tracks", reaktiv: "React" },

  /** Die beiden Schalter oben: React (Musik) und Effekte (Bewegung) */
  effekte: {
    name: "Effekte",
    anhalten: "Effekte anhalten",
    fortsetzen: "Effekte fortsetzen",
    reaktTitel: "Die Seite reagiert auf laufende Musik",
    reaktHinweis: "Die Seite reagiert jetzt auf die Musik. Abschalten: „React“ oben.",
  },

  /** Anzeige unter einem gestarteten YouTube-Video */
  video: { laeuft: "Läuft gerade", pausiert: "Pausiert", gewaehlt: "Ausgewählt" },

  start: {
    titelZeile1: "Beats,",
    titelZeile2: "Musik & mehr.",
    intro: "Alles, was auf YouTube läuft, und unveröffentlichte Tracks.",
    knopfBeats: "Alle Beats",
    knopfWip: "Work in Progress",
    neuesterBeat: "Neuester Beat",
    ueberschriftBeats: "Frisch vom Kanal",
    ueberschriftWip: "IDs",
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
    zufall: "Zufalls-Beat",
    weitere: "Weitere Beats",
    vorheriger: "Vorheriger Beat",
    naechster: "Nächster Beat",
    filter: {
      suche: "Suche",
      suchePlatzhalter: "Name, Artist oder Stil",
      sortieren: "Sortieren",
      sortierung: { neu: "Neueste", alt: "Älteste", az: "A–Z" },
      jahr: "Jahr",
      alleJahre: "Alle",
      nurFree: "Nur „FREE“-Titel",
      von: "von",
      angezeigt: "angezeigt",
      mehrLaden: "Mehr laden",
      leerTitel: "Keine Treffer",
      leerText: "Probier einen anderen Suchbegriff oder setz die Filter zurück.",
      zuruecksetzen: "Filter zurücksetzen",
    },
  },

  wip: {
    titel: "Work in Progress",
    intro: "Unfertige Beats, Skizzen und Demos. Teilbar per Link.",
    von: "Unfertiger Track von skeepz",
    hochladen: "Track hochladen",
    hochladenHinweis: "(nur mit Passwort)",
    leerTitel: "Noch keine Tracks",
    leerText: "Sobald etwas hochgeladen ist, steht es hier.",
    fehlerTitel: "Nicht erreichbar",
    fehlerText: "Die Tracks konnten nicht geladen werden. Bitte die Seite neu laden.",
    einzelHinweis: "Unfertiger Stand. Nicht weiterveröffentlichen, die Rechte bleiben bei skeepz.",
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

  upload: {
    titel: "Hochladen",
    seitenTitel: "Verwalten",
    intro: "Nur für skeepz. Hier lädst du Tracks hoch und verwaltest sie.",
    passwort: "Passwort",
    passwortFehlt: "Bitte zuerst das Passwort eingeben.",
    dateien: "Audiodateien (bis 200 MB je Datei)",
    ziehen: "Oder Dateien hierher ziehen.",
    hinzugefuegt: "Dateien in der Liste",
    fuerAlle: "Für alle Dateien",
    download: "Download erlauben",
    sichtbar: "In der Playlist zeigen",
    sichtbarHinweis: "Ausgeschaltet heißt: nur per Link erreichbar.",
    titelFeld: "Titel",
    notiz: "Notiz für Hörer (optional)",
    starten: "Hochladen",
    laeuft: "Lädt hoch…",
    erneut: "Erneut versuchen",
    entfernen: "Entfernen",
    ausListe: "Aus Liste nehmen",
    zurPlaylist: "Zur Playlist",
    bereit: "Bereit",
    wartet: "Wartet",
    analyse: "Waveform wird berechnet…",
    speichern: "Speichern…",
    raeumtAuf: "Reste werden gelöscht…",
    fertig: "Hochgeladen",
    fortschritt: "Upload-Fortschritt",
    verlassen: "Seite offen lassen: Schließen oder Neuladen bricht den Upload ab.",
    fehler: {
      passwort: "Passwort falsch. Die Warteschlange ist angehalten.",
      netz: "Netzwerkfehler. Verbindung prüfen und erneut versuchen.",
      speicher: "Der Speicher hat den Upload nicht angenommen. Bitte erneut versuchen.",
      format: "Ungültige Datei: nur MP3, WAV, AIFF, FLAC, OGG oder M4A.",
      zuGross: "Ungültige Datei: größer als 200 MB.",
      leer: "Ungültige Datei: sie ist leer.",
      unlesbar: "Ungültige Datei: sie konnte nicht gelesen werden. Bitte neu auswählen.",
      angaben: "Angaben ungültig. Titel und Notiz prüfen.",
      aufraeumen: "Reste des Uploads konnten nicht gelöscht werden.",
    },
  },

  verwaltung: {
    titel: "Deine Tracks",
    laden: "Tracks anzeigen",
    neuLaden: "Liste neu laden",
    laedt: "Lädt…",
    hinweis: "Gib oben das Passwort ein, um alle Tracks zu sehen.",
    leer: "Noch keine Tracks.",
    nurLink: "Nur per Link",
    inPlaylist: "In der Playlist",
    mitDownload: "Download an",
    bearbeiten: "Bearbeiten",
    speichern: "Speichern",
    abbrechen: "Abbrechen",
    gespeichert: "Gespeichert",
    loeschen: "Löschen",
    loeschenFrage: "endgültig löschen?",
    loeschenFolge: "Audio und Angaben werden entfernt. Das lässt sich nicht rückgängig machen.",
    loeschenJa: "Ja, endgültig löschen",
    geloescht: "Gelöscht",
    fehler: {
      passwort: "Passwort falsch.",
      netz: "Netzwerkfehler. Verbindung prüfen und erneut versuchen.",
      speicher: "Das hat nicht geklappt. Bitte erneut versuchen.",
      fehlt: "Diesen Track gibt es nicht mehr. Lade die Liste neu.",
      angaben: "Angaben ungültig. Titel und Notiz prüfen.",
    },
  },

  /** Seite für Adressen, die es nicht gibt */
  nichtGefunden: {
    code: "404",
    titel: "Hier läuft nichts",
    text: "Diese Seite gibt es nicht (mehr).",
    start: "Zur Startseite",
    beats: "Alle Beats",
  },

  fusszeile: {
    hinweis: "Privates Hobbyprojekt, nicht kommerziell. Rechte bleiben bei den jeweiligen Rechteinhabern.",
  },

  datenschutz: [
    {
      titel: "Grundsatz",
      text: "Diese Seite setzt keine Tracking-Cookies und hat kein Formular für Besucher. Für Besucherstatistiken nutzt sie Vercel Web Analytics.",
    },
    {
      titel: "Statistik",
      text: "Wenn du die Seite besuchst, erfasst Vercel Web Analytics ohne Cookies zum Beispiel Seitenaufrufe, Zeitpunkt, verweisende Seite (Referrer), ungefähren Standort (Land, Region, Stadt), Gerätetyp, Betriebssystem und Browser. Vercel verarbeitet diese Daten und zeigt sie als zusammengefasste Statistik. Die WIP-Seiten unter /ids werden dabei nicht gezählt.",
    },
    {
      titel: "YouTube",
      text: "Das YouTube-Video wird erst geladen, wenn du auf Abspielen klickst (youtube-nocookie.com). Ab dann können Daten wie deine IP-Adresse an Google übertragen werden. Auf der Beats-Seite startet nach dem Ende eines Videos automatisch das nächste. Vorschaubilder liefert der eigene Server aus.",
    },
    {
      titel: "Einstellungen",
      text: "Lautstärke, der React-Schalter und der Effekte-Schalter werden nur in deinem Browser gespeichert (localStorage) und nicht übertragen.",
    },
    {
      titel: "Hosting",
      text: "Die Seite und die Audiodateien liegen bei Vercel. Dabei können technisch notwendige Server-Logs verarbeitet werden.",
    },
  ],
};
