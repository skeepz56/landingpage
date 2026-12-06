# Project State

Stand: 2026-12-06

## Aktuell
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

## Offen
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
