# Project State

Stand: 2026-12-06

## Aktuell
- Live-Stand (vorher nur als CLI-Deployment) ist im Repo.
- Branch `feat/live-stand-und-relaunch`: YouTube-Auto-Import, neuer WIP-Player und Playlist,
  Uploads über 4,5 MB, Range-Streaming, Redesign.
- Branch `feat/vercel-analytics`: Vercel Web Analytics eingebaut (`src/components/analytics.tsx`),
  Seiten unter `/ids` werden nicht gezählt, Datenschutztext angepasst.

## Offen
- [ ] Web Analytics im Vercel-Dashboard für das Projekt `landingpage` aktivieren (danach neu deployen)
- [ ] Upload-Passwort `VERFIZIERUNG` in Vercel durch langen Zufallswert ersetzen
- [ ] Upload und echte Tracks auf dem Vorschau-Deployment testen
- [x] Anfragen- und Impressumsseite entfernt (Entscheidung: privates Hobbyprojekt)
- [ ] Datenschutzerklärung: Angaben zum Verantwortlichen offen
- [ ] Optional: eigene Domain, Tracks löschen/umbenennen
