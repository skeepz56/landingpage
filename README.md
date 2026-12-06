# skeepz

Beat-Portfolio mit YouTube-Import und Work-in-Progress-Player. Next.js 16, React 19, Tailwind 4, Vercel.

## Arbeitsablauf

`main` ist Produktion (Vercel deployt jeden Push). Änderungen auf einem Branch, Pull Request,
Vorschau-Deployment prüfen, dann mergen. Kein `vercel --prod` aus lokalen Ordnern.

```bash
npm ci
npm run dev
npm run lint
npm run build
```

## Umgebungsvariablen (Vercel)

| Name | Zweck |
| --- | --- |
| `VERFIZIERUNG` | Upload-Passwort (lang und zufällig). Fallback: `IDS_UPLOAD_TOKEN` |
| `BLOB_READ_WRITE_TOKEN` | privater Blob-Store für WIP-Tracks |
| `YOUTUBE_API_KEY` | Schlüssel für die YouTube Data API v3: damit erscheinen alle Beats des Kanals. In Vercel für Production und Preview setzen, danach neu deployen. Nur serverseitig, nie mit `NEXT_PUBLIC_` |

Ohne diese Variablen läuft die Seite; der Stash-Bereich meldet "nicht erreichbar", bei den Beats
erscheinen nur Archiv und die neuesten Uploads.

Schlüssel anlegen: Google Cloud Console, Projekt wählen, "YouTube Data API v3" aktivieren, API-Schlüssel
erstellen und auf diese API einschränken. Lokal in `.env.local` (wird nicht eingecheckt).

## Inhalte

- Beats werden stündlich neu geladen: mit `YOUTUBE_API_KEY` alle Uploads des Kanals, sonst (oder bei
  API-Fehlern) aus dem YouTube-RSS, das nur die neuesten 15 liefert. `src/data/beats.ts` ist das Archiv
  mit festen Slugs und lokalen Vorschaubildern.
- **Beats ausblenden oder umbenennen:** `src/content/beats-auswahl.ts`. Shorts (bis 60 s oder #shorts),
  Remixe, Edits, Remakes und Sample Packs werden automatisch aussortiert.
- **Texte ändern:** alles Sichtbare steht in `src/content/texte.ts`. Direkt im Browser:
  <https://github.com/skeepz56/landingpage/edit/main/src/content/texte.ts> (Text ändern, commit, Vercel deployt).
- **React-Modus bei YouTube:** Tempo je Beat in `src/content/bpm.ts` eintragen.
- Privates, nicht kommerzielles Hobbyprojekt: keine Anfragen- und keine Impressumsseite.
- Stash-Tracks (früher WIP/IDs): Upload unter `/stash/upload`, Details in `docs/IDS_UPLOAD.md` (API-Routen heißen weiterhin `/api/ids/...`).
- Tests: `npm test` (vitest, reine Funktionen); CI läuft über `.github/workflows/ci.yml`.
