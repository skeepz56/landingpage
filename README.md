# Dein Projekt — Landingpage

Moderne, responsive Landingpage auf Basis von Next.js 16, React 19, TypeScript und Tailwind CSS 4. Gebaut als Startpunkt, der später zur Web-App erweitert werden kann.

## Lokal starten

```bash
npm install
npm run dev
```

Öffne <http://localhost:3000>.

## Commands

| Command | Zweck |
| --- | --- |
| `npm run dev` | Entwicklungsserver mit Hot Reload |
| `npm run lint` | ESLint |
| `npm run build` | Produktions-Build + Typecheck |
| `npm run start` | Produktions-Build lokal starten |

## Inhalte anpassen

- **Name, Beschreibung, E-Mail, Navigation:** `src/config/site.ts`
- **Texte und Sektionen:** `src/app/page.tsx`
- **Farben/Design:** Tailwind-Klassen in den Komponenten; globale Styles in `src/app/globals.css`
- **Header/Footer:** `src/components/`

## Deployment

Live: <https://landingpage-taupe-phi.vercel.app>

Code: <https://github.com/skeepz56/landingpage>

Aktuell per Vercel CLI deployed. Für Auto-Deploy:

1. GitHub-Repo erstellen und Code pushen.
2. Vercel-Projekt mit dem Repo verbinden (Dashboard → Project → Settings → Git).
3. Jeder Push auf `main` deployt automatisch; Branches/PRs erhalten Preview-URLs.

Manuell deployen:

```bash
vercel deploy --prod
```

## Struktur

```text
src/
├── app/            # Layout, Seite, globale Styles
├── components/     # Header, Footer
└── config/         # zentrale Seitenkonfiguration
```

## Dokumentation

- `AGENTS.md` — Regeln und Commands für die Zusammenarbeit
- `docs/PROJECT_STATE.md` — aktueller Stand und nächste Schritte
- `docs/DECISIONS/ADR-0001-nextjs.md` — Warum Next.js
