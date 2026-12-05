# skeepz · Beatspage

Persönliche **Beat-Portfolio-Website** auf Basis Next.js 16 + React 19 + TypeScript + Tailwind CSS 4.
Fertige Beats hörbar (YouTube-Embed), unfertige **Work-in-Progress**-Tracks über direkten Link teilbar.

## Lokal starten
```bash
npm install
npm run dev      # http://localhost:3000
```
> Node liegt unter `C:\Program Files\nodejs` (ggf. PATH setzen); PowerShell `npm.cmd` nutzen.

## Commands
| Command | Zweck |
| --- | --- |
| `npm run dev` | Dev-Server |
| `npm run lint` | ESLint |
| `npm run build` | Produktions-Build + Typecheck |
| `npm run start` | Build lokal starten |
| `npx html-validate <datei>` | statische Markup-Prüfung (optional) |
| `npx pa11y --standard WCAG2AA <url>` | Accessibility (optional) |

## Struktur
```
src/
├── app/            # Routen: /, /beats, /beats/[slug], /ids, /ids/[slug], /kontakt, /impressum, /datenschutz, robots, sitemap
├── components/     # Header, Footer, BeatCard, YouTubeEmbed, AudioPlayer, BeatFilter, ShareButton, ...
├── config/site.ts  # zentrale Konfiguration (Name skeepz, URL, Nav, Kontakt)
├── data/beats.ts   # Snapshot aus YouTube-RSS (@Skeepz) — NICHTS erfinden
├── data/ids.ts     # Work-in-Progress-Tracks (Phase 1) — siehe docs/IDS_UPLOAD.md
└── lib/types.ts    # Beat / UnfinishedTrack
```

## Inhalte anpassen
- **Name/URL/Nav/Kontakt:** `src/config/site.ts`
- **Beats:** `src/data/beats.ts` (aus YouTube-RSS; optional verifizierbare `genre`/`bpm`/`musicalKey`)
- **WIP/IDs:** `src/data/ids.ts` (+ Object Storage; Phase 2 `docs/IDS_UPLOAD.md`)
- **Design:** Tokens in `src/app/globals.css`, siehe `DESIGN.md`
- **Rechtliches:** `/impressum`, `/datenschutz` (`[NEEDS INPUT]`)

## Konzept-Doku
`PRODUCT.md`, `DESIGN.md`, `EVIDENCE.md`, `docs/IDS_UPLOAD.md`, `docs/PROJECT_STATE.md`, `AGENTS.md`.

## Technische Entscheidung
**Hybrid:** fertige Beats → **YouTube-Embed** (nocookie, Click-to-load); **WIP/IDs → eigenes Hosting**.
Siehe Konzept + `docs/IDS_UPLOAD.md`.

## Verifikation vor Abschluss (Pflicht)
`npm run lint` → `npm run build` → (optional) html-validate/pa11y → Browser-Check Desktop+Mobil → **Code-Review-Gate**.
Keine erfundenen Inhalte; `[NEEDS INPUT]` statt Raten.
