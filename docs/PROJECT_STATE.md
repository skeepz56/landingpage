# Project State

Stand: 2026-12-05

## Aktuell

- Next.js-16-Grundgerüst erstellt (App Router, TypeScript, Tailwind 4).
- Responsive Landingpage mit Hero, Leistungen, Über uns, Ablauf und Kontakt.
- Zentrale Konfiguration in `src/config/site.ts`.
- Header/Footer als wiederverwendbare Komponenten.
- `npm run lint` und `npm run build` laufen erfolgreich.
- Lokaler Dev-Server: <http://localhost:3000>
- Vercel-Projekt `skeepz/landingpage` verknüpft.
- Produktions-Deployment live: <https://landingpage-taupe-phi.vercel.app>
- Vercel-Agent-Skills global installiert (`~\.agents\skills`).
- Vercel-MCP global konfiguriert (`~\.config\opencode\opencode.json`).
- GitHub: `gh` angemeldet als `skeepz56`, Git-User gesetzt (noreply-Adresse).
- GitHub-Repo öffentlich: <https://github.com/skeepz56/landingpage>
- Erster Commit `7af425f` auf `main`, gepusht.
- Vercel-Konto mit GitHub verbunden (Login Connection + GitHub App installiert).
- `vercel git connect` erfolgreich: **Auto-Deploy bei Push auf `main`** getestet (Push `247c653` → neuer Produktions-Build).
- Vercel-MCP autorisiert und in OpenCode nutzbar (`tools.vercel.*`).

## Offen

- [ ] Branding/Texte durch echte Inhalte ersetzen
- [ ] Optional: eigene Domain verbinden
- [ ] Optional: Impressum/Datenschutz ergänzen (bei öffentlicher Seite in Deutschland relevant)

## Bekannte Probleme

- Keine.

## Nächste Schritte

1. Inhalte klären: Name, Zweck, Zielgruppe, Kontaktweg.
2. Placeholder-Texte in `src/config/site.ts` und `src/app/page.tsx` ersetzen.
3. Accounts erstellen, authentifizieren, Repo pushen, Vercel deployen.
