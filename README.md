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

Ohne diese Variablen läuft die Seite; der WIP-Bereich meldet "nicht erreichbar".

## Inhalte

- Beats kommen automatisch aus dem YouTube-RSS (stündlich). Der Feed liefert nur die neuesten 15;
  `src/data/beats.ts` ist das Archiv, damit ältere nicht verschwinden.
- **Texte ändern:** alles Sichtbare steht in `src/content/texte.ts`. Direkt im Browser:
  <https://github.com/skeepz56/landingpage/edit/main/src/content/texte.ts> (Text ändern, commit, Vercel deployt).
- **React-Modus bei YouTube:** Tempo je Beat in `src/content/bpm.ts` eintragen.
- Privates, nicht kommerzielles Hobbyprojekt: keine Anfragen- und keine Impressumsseite.
- WIP-Tracks: Upload unter `/ids/upload`, Details in `docs/IDS_UPLOAD.md`.
