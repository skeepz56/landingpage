/**
 * ALLE SICHTBAREN TEXTE DER SEITE.
 *
 * Zum Ändern: nur den Text zwischen den Anführungszeichen anpassen, speichern (commit).
 * Vercel baut die Seite dann automatisch neu. Anführungszeichen und Kommas stehen lassen.
 */
export const texte = {
  /** Beschreibung für Suchmaschinen und Link-Vorschauen */
  beschreibung: "skeepz macht Beats. Hier hörst du, was ich auf YouTube veröffentliche, und im Stash, was noch nicht draußen ist.",

  menue: { start: "Start", beats: "Beats", stash: "Stash", reaktiv: "React" },

  /** Die beiden Schalter: React (Musik, oben) und Effekte (Bewegung, unten im Footer) */
  effekte: {
    name: "Effekte",
    anhalten: "Effekte anhalten",
    fortsetzen: "Effekte fortsetzen",
    reaktTitel: "Die Seite tanzt zur Musik mit",
    reaktHinweis: "Die Seite tanzt jetzt zur Musik mit. Ausschalten kannst du das oben mit dem Balken-Knopf.",
  },

  /** Anzeige unter einem gestarteten YouTube-Video */
  video: { laeuft: "Läuft gerade", pausiert: "Pausiert", gewaehlt: "Ausgewählt" },

  start: {
    titelZeile1: "Beats,",
    titelZeile2: "Musik & mehr.",
    intro: "Ich mache Beats. Hier hörst du, was auf YouTube läuft, und im Stash, was noch keiner kennt.",
    knopfBeats: "Alle Beats",
    knopfStash: "Zum Stash",
    neuesterBeat: "Neuester Beat",
    ueberschriftBeats: "Letzte Beats",
    ueberschriftStash: "Stash",
    textStash: "Hier findest du meine unveröffentlichten Tracks.",
    knopfAlleStash: "Ganzen Stash öffnen",
    stashLeer: "Im Moment liegt hier nichts. Schau bald wieder vorbei.",
    stashFehler: "Der Stash ist gerade nicht erreichbar. Versuch es später nochmal.",
  },

  beats: {
    titel: "Alle Beats",
    intro: "Alles, was ich auf YouTube droppe.",
    hinweisFree: "„FREE“ steht so im Titel, ist aber keine Lizenz.",
    youtube: "Auf YouTube öffnen",
    zufall: "Zufalls-Beat",
    zurueckListe: "Alle Beats",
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

  stash: {
    titel: "Stash",
    intro: "Hier findest du meine unveröffentlichten Tracks.",
    von: "Aus dem Stash von skeepz",
    metaBeschreibung: "Unveröffentlichte Tracks von skeepz zum Reinhören.",
    metaEinzel: "Ein unveröffentlichter Track von skeepz.",
    listeLabel: "Alle Tracks im Stash",
    download: "Herunterladen",
    audioFehler: "Der Track lässt sich gerade nicht abspielen. Lade die Seite neu und versuch es nochmal.",
    hochladen: "Track hochladen",
    hochladenHinweis: "(nur mit Passwort)",
    leerTitel: "Noch leer",
    leerText: "Gerade liegt hier nichts. Schau bald wieder vorbei.",
    fehlerTitel: "Nicht erreichbar",
    fehlerText: "Der Stash lässt sich gerade nicht laden. Lade die Seite einfach neu.",
    einzelHinweis: "Noch nicht draußen – bitte nicht weiterverbreiten.",
    zurueck: "Zurück zum Stash",
    teilen: "Link teilen",
    kopiert: "Link kopiert",
    linkKopieren: "Link kopieren",
    manuell: "Link markieren und kopieren:",
    neu: "NEU",
    kopiertTape: "KOPIERT",
    nochmal: "Nochmal hören",
    mehr: "Mehr aus dem Stash",
    endeTitel: "Das war's",
    neuLaden: "Neu laden",
  },

  /** Persönliche Links (/s/<token>) */
  link: {
    abgelaufenTitel: "Link abgelaufen",
    abgelaufenText: "Dieser persönliche Link ist abgelaufen, wurde zurückgezogen oder hat einen Tippfehler. Frag skeepz nach einem neuen.",
    meta: "Ein unveröffentlichter Track von skeepz, nur für dich.",
    hinweis: "Nur für dich – bitte nicht weitergeben.",
    start: "Zur Startseite",
  },

  /** Text in den automatisch erzeugten Vorschaubildern (Link-Vorschau) */
  og: { stempel: "UNRELEASED", beat: "BEAT" },

  /** Schwebende Leiste unten, wenn ein Stash-Track läuft */
  miniPlayer: {
    name: "Mini-Player",
    zumTrack: "Zum Track im Stash",
    schliessen: "Player schließen",
    fehler: "Der Track lässt sich gerade nicht abspielen.",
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
    sichtbar: "Im Stash zeigen",
    sichtbarHinweis: "Ausgeschaltet heißt: nur per Link erreichbar.",
    titelFeld: "Titel",
    notiz: "Notiz für Hörer (optional)",
    starten: "Hochladen",
    laeuft: "Lädt hoch…",
    erneut: "Erneut versuchen",
    entfernen: "Entfernen",
    ausListe: "Aus Liste nehmen",
    zurPlaylist: "Zum Stash",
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
    titel: "Deine Stash-Tracks",
    laden: "Tracks anzeigen",
    neuLaden: "Liste neu laden",
    laedt: "Lädt…",
    hinweis: "Gib oben das Passwort ein, um alle Tracks zu sehen.",
    leer: "Noch keine Tracks.",
    nurLink: "Nur per Link",
    inPlaylist: "Im Stash",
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
  fehler: {
    titel: "Da ist was schiefgelaufen",
    text: "Die Seite konnte nicht geladen werden. Versuch es noch einmal.",
    neuLaden: "Neu laden",
    start: "Zur Startseite",
  },
  nichtGefunden: {
    code: "404",
    titel: "Hier läuft nichts",
    text: "Diese Seite gibt es nicht. Vielleicht ist der Link alt oder hat einen Tippfehler.",
    start: "Zur Startseite",
    beats: "Alle Beats",
    stash: "Zum Stash",
  },

  fusszeile: {
    hinweis: "Mein Hobbyprojekt, nicht kommerziell. Die Rechte an der Musik liegen bei den jeweiligen Rechteinhabern.",
  },

  datenschutz: [
    {
      titel: "Grundsatz",
      text: "Diese Seite setzt keine Tracking-Cookies und hat kein Formular für Besucher. Für Besucherstatistiken nutzt sie Vercel Web Analytics.",
    },
    {
      titel: "Statistik",
      text: "Wenn du die Seite besuchst, erfasst Vercel Web Analytics ohne Cookies zum Beispiel Seitenaufrufe, Zeitpunkt, verweisende Seite (Referrer), ungefähren Standort (Land, Region, Stadt), Gerätetyp, Betriebssystem und Browser. Vercel verarbeitet diese Daten und zeigt sie als zusammengefasste Statistik. Die Stash-Seiten unter /stash werden dabei nicht gezählt.",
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
