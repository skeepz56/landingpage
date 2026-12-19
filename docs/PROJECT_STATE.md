# Project State

Stand: 2026-12-19

## Aktuell
- Branch `feat/metadaten-redis` (ADR-0003, 2026-12-19): Der Hobby-Blob-Store wurde gesperrt (Kontingent durch Metadaten-Lesezugriffe und `list()` aufgebraucht, frei etwa ab 13.01.).
  Alle kleinen JSON-Daten (Track-Meta, Index, Links, Tapes, Jetzt/Demnächst, Beat-Angaben, Beat-Cache) liegen jetzt in Upstash Redis; Blob hält nur Audio und Anhänge.
  Lese-Rückfall übernimmt Bestandsdaten beim ersten Lesen, `POST /api/ids/migrate` übernimmt alles auf einmal inkl. fehlender v1-Audiopfade. Fehlerbehandlung „Nicht erreichbar“ bleibt.
  Geprüft: vitest (neu: kv, Rückfall, listWip über Index, Übernahme), lint, build. Nicht gegen echtes Upstash/Blob geprüft.
- Fokus-Entscheidung (2026-12-06, ADR-0002): Der Stash ist der Schwerpunkt, die YouTube-Beats bleiben Archiv und werden nur gepflegt.
  PRODUCT.md, AGENTS.md und DESIGN.md angepasst.
- Branch `feat/video-lautstaerke`: eigene Lautstärke-Leiste (`src/components/video-volume.tsx`) unter YouTube-Embeds, weil YouTubes Regler im iframe
  beim Verlassen zuklappt. Sie erscheint unter dem Video (Beat-Karten, Detailseite, Startseite, Visualizer über `YouTubeEmbed`, Radio-Leiste), nie darüber,
  und nutzt dieselbe Lautstärke wie der Stash-Player (`skeepz:wip-volume`). `useVideoBridge` sendet setVolume/mute/unMute, sobald der Player antwortet und bei jeder
  Änderung; meldet YouTube einen anderen Wert (eigener Regler), wird der gemeinsame Zustand nachgeführt (Echo-Schutz: Toleranz 1 %, 800 ms Sperre nach dem Senden).
  M schaltet stumm, nur mit Fokus in der Leiste und nur bei aktiven Kürzeln. iOS: `volume` ist dort nicht setzbar, daher nur Stumm-Knopf
  (`volumeWorks()` jetzt in `src/lib/volume-support.ts`, auch vom A/B-Vergleich genutzt). Geprüft: lint, tsc, vitest (neu: `video-volume.test.ts`), build,
  `/`, `/beats`, `/stash` liefern 200. Nicht in einem echten Browser getestet (Rückmeldung von YouTube, iOS).
- Live-Stand (vorher nur als CLI-Deployment) ist im Repo.
- Branch `feat/live-stand-und-relaunch`: YouTube-Auto-Import, neuer WIP-Player und Playlist,
  Uploads über 4,5 MB, Range-Streaming, Redesign.
- Branch `feat/vercel-analytics`: Vercel Web Analytics eingebaut (`src/components/analytics.tsx`),
  Seiten unter `/ids` werden nicht gezählt, Datenschutztext angepasst.

- Branch `feat/alle-beats`: alle Beats über die YouTube Data API (Rückfall: Archiv + RSS), Shorts und
  Nicht-Beats aussortiert, neue Namenserkennung, Filter auf `/beats`, Filmkorn als PNG (`public/grain.png`)
  statt SVG-Filter (vermuteter Auslöser eines grauen Rechtecks beim Scrollen, nicht bestätigt).
- Branch `feat/upload-verwaltung`: Mehrfach-Upload mit Status je Datei, Track-Verwaltung (umbenennen, Notiz,
  Download, Sichtbarkeit, Löschen) auf `/ids/upload`, Tracks „nur per Link“ (siehe docs/IDS_UPLOAD.md).
  Lokal gegen einen Blob-Emulator getestet, noch nicht gegen den echten Speicher. Datenschutztext geprüft,
  unverändert.

- Auf `main` (live seit 2026-12-06): Wärmekamera-Titel, Tape-Bänder, Thermal-Foil-Karten,
  Cover-Morph und die Punkte F1–F16 der UI-Kritik (React/Effekte-Schalter, ein Player zur Zeit,
  Zufalls-Beat, Filter in der URL, 404-Seite). Regeln dazu in `DESIGN.md`.

- Branch `fix/katalog-paket-a`: Player-Position als externer Store (kein Re-Render pro Frame), Tastenkürzel nur
  mit Fokus im Player, Media Session (Artwork, Seek, Positionsstatus), kein Waveform-Voll-Download für Besucher,
  öffentliche Track-Liste per `"use cache"` + Tag `wip` (Invalidierung in `/api/ids`), `readWipMeta` pro Anfrage gecacht,
  404 schon in `generateMetadata`, `error.tsx`/`global-error.tsx`, Sicherheits-Header, YouTube-Thumbnails unoptimiert,
  Tapes (30 Namen, Breite nur bei Resize), Mini-Leiste (44 px, scroll-padding), Überschrift „Letzte Beats“,
  Namenskorrektur WAMRTH → WARMTH (`korrekturen` in `src/content/beats-auswahl.ts`).

- Branch `feat/katalog-paket-b`: Vorschaubilder je Stash-Track (Waveform im Wärmeverlauf, Stempel) und je Beat
  (YouTube-Thumbnail), Playlist mit Equalizer, Fortschrittsleiste und NEU-Tape, Ende-Panel beim Einzeltrack,
  Peach-Zone `data-zone="stash"`, Lade-Ring am Play-Knopf, Tab-Titel „▶ Titel · skeepz“, `BackLink`, Skeletons,
  404 mit HeroTitle, Neu-laden-Knopf im Stash, Pill-Schalter „Nur FREE“, PWA (`manifest.ts`, `icon.tsx`,
  `apple-icon.tsx`), JSON-LD (Person, VideoObject). Nicht umgesetzt: Dela Gothic in den Vorschaubildern
  (ImageResponse braucht TTF/OTF, keine neue Abhängigkeit/Datei), Zufalls-Beat-Route (gibt es nur als Knopf auf `/beats`).

- Branch `feat/stash-links-hoerzaehler`: persönliche Links je Track (`/s/<token>`, Ablauf, Download-Freigabe, Widerruf),
  Track-Schalter `openLink` (aus = `/stash/wip/<id>` und offenes Audio gesperrt, nur persönliche Links), anonymer Hörzähler
  über Upstash-Redis-REST (`src/lib/stats.ts`, `POST /api/stash/listen`, Anzeige in der Verwaltung), Datenschutztext ergänzt.
  Datenmodell und Routen: docs/IDS_UPLOAD.md. Noch nicht gegen den echten Blob-Speicher und echtes Upstash getestet.

- Branch `feat/stash-versionen`: mehrere Audio-Versionen je Stash-Track (`versions`/`current` in meta.json, Pfad je Version,
  rückwärtskompatibel ohne Migration), `?v=<n>` am Audio, Versionsliste im Player (Einzelseite und `/s/<token>`),
  Verwaltung: neue Version hochladen, zur aktuellen machen, löschen. Reine Logik und Selbstprüfung: `src/lib/wip-meta.ts`.
  Noch nicht gegen den echten Blob-Speicher und Bestandsdaten getestet. Datenmodell: docs/IDS_UPLOAD.md.

- Branch `fix/katalog-paket-e`: Owner-Bereich mit Summe der Plays; React-Modus ohne Web Audio (Puls aus gespeicherter Waveform, damit iOS im
  Hintergrund weiterspielt); stabile Beat-Adresse `/beats/v/<videoId>` (308 auf den Slug) und Umleitung von Slugs mit Video-ID;
  letztes YouTube-API-Ergebnis als Rückfall in `site/beats-cache.json` (privater Blob, Schreiben nur bei Änderung, höchstens 1×/Stunde je Instanz);
  LightField 12 fps ohne Musik, Pause bei verdecktem Tab, Context-Verlust, gröber auf Touch; HeroTitle ohne getImageData/shadowBlur pro Frame;
  Waveform-Analyse beim Upload mit 11 kHz und im Web Worker; vitest (`npm test`) und CI (`.github/workflows/ci.yml`); Doku `/ids` → `/stash`.
  Bewusst offen: Hörfassung (WAV → AAC) braucht eine Muxer-Abhängigkeit. Echter 404-Status für `/s/<token>` und `/stash/wip/<id>` nicht
  umgesetzt: Mit Cache Components startet die Antwort mit dem Shell als 200, nur ein Proxy-Check (Blob-Zugriff pro Anfrage) könnte 404 liefern;
  `notFound()` rendert die 404-Seite mit `noindex`. Playzahlen: nur Gesamtsumme, kein 7-Tage-Wert (Zähler speichert keine Zeitreihe).

- Branch `feat/katalog-paket-f`: Wärme-Wipe beim Seitenwechsel, Wortmarke/Kopfzeile/Sektionsüberschriften mit Wärme-Effekten, gestaffeltes
  Hero-Intro, atmendes Play-Badge, Tape-Hover (Thermal-Outline), FREE als Lime-Mini-Tape, Touch-Glanz, Thermal-Scan beim Zufalls-Beat,
  Filter-Einblenden, automatisches Nachladen, Nachbar-Beats mit Cover-Morph, J/L und Wischen, Equalizer auf der Detailseite,
  Kürzel-Übersicht (`?`) mit Abschalter (WCAG 2.1.4), Klick-Töne als Opt-in. Regeln in `DESIGN.md`. Noch nicht auf echtem Handy/Safari geprüft
  (View-Transition-Maske, `animation-timeline`).

- Branch `feat/katalog-paket-g`: Mini-Waveform-Sparkline in der Stash-Playlist, Waveform-Entwicklung (500 ms), Playhead-Glow und Thermal-Hover-Zeit,
  Mini-Player einzeilig auf Mobil (Tippen/Wischen/Knopf) und eigener Wärme-Fortschrittsregler, kalter Leerzustand im Stash, Karte „Gerade dran“
  (`site/now.json`, `/api/ids/now`), Status je Track mit Filter-Chips und Beat-Verknüpfung (`/beats/[slug]`-Hinweis), Lyrics, Credits, Marker (Kapitel),
  RSS `/feed.xml`. Daten und Routen: docs/IDS_UPLOAD.md. Noch nicht auf echtem Handy/Safari und nicht gegen den echten Blob-Speicher geprüft
  (lokal ohne Blob-Token: Build, Tests, Feed und 401 bei `PUT /api/ids/now` geprüft).

- Branch `feat/katalog-paket-h`: Beat-Angaben (BPM, Tonart, Stimmungen, Serie, Collabs) per Blob `site/beat-meta.json` und Editor `/stash/upload/beats`,
  Filter für BPM/Tonart/Stimmung/Serie und Kürzel `/`, Serien- und Collab-Seiten, Radio-Modus (Leiste, Queue in `src/lib/radio.ts`), Vollbild-Visualizer,
  Stats-Band, `/wrapped/[jahr]` mit Vorschaubild, `/story` (Handeinträge: `src/content/timeline.ts`, leer), `/about` (Inhalt: `src/content/about.ts`, leer, daher nicht in der Navigation),
  „Demnächst“ mit Countdown (`site/upcoming.json`). Daten und Routen: docs/IDS_UPLOAD.md. Lokal geprüft: Lint, tsc, 82 Tests, Build, Seiten 200, PUT ohne Passwort 401,
  Radio (Start, Nächster, Stopp) im Browser. Nicht gegen echten Blob-Speicher, nicht auf echtem Handy/Safari geprüft. Hinweise: `generateStaticParams` liefert mit Cache Components
  mindestens einen Parameter (Platzhalter `__leer__`/`0` ohne Daten, 404 per `notFound()`); „Stunden Musik“ nur, wenn jeder Beat eine Länge hat (Länge kommt nur aus der YouTube Data API;
  der Beat-Cache `site/beats-cache.json` füllt sich damit nach dem nächsten API-Lauf); Radio kennt keinen YouTube-Fehlerfall (ein nicht abspielbares Video bleibt stehen, „Nächster“ hilft).

- Branch `feat/katalog-paket-i`: A/B-Vergleich zweier Versionen (zwei synchrone audio-Elemente, 10-ms-Überblendung, Taste A/B, Lautheitsangleichung über `loudness` je Version),
  persönliche Tapes (`/t/<id>`, `ids/tapes/`, Audio über `?t=`, Hörzähler `stats:tape:<id>`, OG-Bild), Owner-Dashboard mit Kacheln und Aufräumen verwaister Uploads
  (`POST /api/ids/cleanup`, Vorschau, Löschen erst mit `confirm`), Owner-Login per HttpOnly-Cookie (12 h, HMAC, Origin-Prüfung; Datenschutztext ergänzt) und Anhänge/Downloads je Track
  (`files` in meta.json, `/stash/wip/<id>/files/<name>`). Daten und Routen: docs/IDS_UPLOAD.md. Lokal geprüft: Lint, tsc, Tests, Build, Statuscodes per curl.
  Nicht gegen echten Blob-Speicher/Upstash, nicht auf echtem iPhone/Safari und nicht im Browser mit echten Versionen geprüft (A/B-Wiedergabe, Cookie-Login, Uploads von 500 MB).
  Bewusst offen: Downloads erscheinen nur auf Einzelseiten (nicht auf `/t/`); der Beat-Angaben-Editor nutzt weiter das Passwortfeld statt des Cookies.

## Offen
- [ ] Nach Freigabe des Blob-Stores (etwa 13.01.): `POST /api/ids/migrate` einmal als Besitzer aufrufen, danach /stash prüfen; im Vercel-Dashboard prüfen, dass normale Seitenaufrufe keine Blob-Operationen mehr zählen
- [ ] `feat/metadaten-redis` nach Preview-Prüfung in main mergen (Besitzer entscheidet)
- [ ] Paket I auf dem Vorschau-Deployment prüfen: Cookie-Login (HTTPS, Abmelden), A/B-Vergleich (Chrome, Safari, iPhone), Tape anlegen/anhören/ablaufen, Anhänge hochladen/freigeben/laden, Dashboard, Aufräumen (nur mit Vorschau beginnen)
- [ ] Paket H auf dem Vorschau-Deployment prüfen: Beat-Angaben speichern (echter Blob), Filter, Serien/Collabs, Radio mit Autoplay (Safari/iOS), Visualizer-Vollbild, Demnächst-Countdown
- [ ] Beat-Angaben, `src/content/about.ts` und `src/content/timeline.ts` vom Owner füllen lassen
- [ ] Paket G auf dem Vorschau-Deployment prüfen: Mini-Player mobil (Tippen, Wischen, Fokus), Waveform-Entwicklung und Playhead-Glow, Statusfilter, Marker/Lyrics, „Gerade dran“, `/feed.xml` mit echten Stash-Tracks
- [ ] Paket F auf dem Vorschau-Deployment prüfen: Wärme-Wipe (Chrome/Safari), Wischen auf Touch, Klick-Töne (iOS braucht Nutzergeste), Kürzel-Dialog mit Screenreader
- [ ] iOS: Hintergrundaudio bei gesperrtem Bildschirm auf echtem iPhone prüfen; Waveform-Worker und Beat-Cache (`site/beats-cache.json`) auf dem Vorschau-Deployment prüfen
- [ ] Versionen auf dem Vorschau-Deployment testen (Bestandstrack: v1 spielt, neue Version hochladen, aktuell setzen, löschen)
- [ ] Upstash einrichten: Vercel → Storage → Upstash for Redis zum Projekt `landingpage` hinzufügen, danach Redeploy
- [ ] Persönliche Links und Hörzähler auf dem Vorschau-Deployment testen (echter Blob-Speicher, Upstash)
- [ ] Mehrfach-Upload und Verwaltung auf dem Vorschau-Deployment mit echtem Blob-Speicher testen
- [ ] BPM je Beat in `src/content/bpm.ts` eintragen (dann Schläge statt weichem Schwellen)
- [ ] Neue Effekte auf echtem Handy (Touch, Autoplay beim nächsten Beat) und mit „Weniger Bewegung“ prüfen
- [ ] `YOUTUBE_API_KEY` in Vercel für Production und Preview setzen, danach Beat-Liste und Namen prüfen
- [ ] Grafikfehler (graues Rauschen über Beat-Karte) auf dem Vorschau-Deployment prüfen
- [ ] Web Analytics im Vercel-Dashboard für das Projekt `landingpage` aktivieren (danach neu deployen)
- [ ] Upload-Passwort `VERFIZIERUNG` in Vercel durch langen Zufallswert ersetzen
- [ ] Upload und echte Tracks auf dem Vorschau-Deployment testen
- [x] Anfragen- und Impressumsseite entfernt (Entscheidung: privates Hobbyprojekt)
- [ ] Datenschutzerklärung: Angaben zum Verantwortlichen offen
- [ ] Optional: eigene Domain
