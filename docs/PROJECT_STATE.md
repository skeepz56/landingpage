# Project State

Stand: 2026-12-05

## Aktuell
- Next.js 16.5 (App Router, Turbopack, Cache Components) für **skeepz**.
- **Fertige Beats** aus YouTube `@Skeepz` (`src/data/beats.ts`, 15 Items),
  Click-to-play-Embed (`youtube-nocookie.com`), `/beats` + `/beats/[slug]`.
- **WIP-Upload aktiv:** `POST /api/ids/upload`, Owner-Token **`VERFIZIERUNG`** (Wert nur in Vercel, nie im Repo),
  privater Vercel-Blob-Store, `meta.json` pro Track, **keine Datenbank**.
- **WIP-Ansichten:** `/ids` (Hub + neuester Track), `/ids/wip` (Playlist mit Waveform,
  Dauer, Play/Pause, Share), `/ids/wip/[slug]` (Detail + Download), Audio-Proxy
  `/ids/wip/[slug]/audio` (öffentlich hörbar, `noindex`).
- **Startseite:** Hero + Wrapped-Card, Featured Beats, WIP-Section mit **neuestem
  hochgeladenen Track** und Button zu `/ids`, Kontakt-CTA.
- **Design:** „Wrapped 2026"-Richtung — Periwinkle/Lime/Coral, Iridescence, Ringe,
  Big Shoulders italic, `.card`/`.pill`/`.btn`; Details in `DESIGN.md`.
- Seiten: `/`, `/beats`, `/beats/[slug]`, `/ids`, `/ids/[slug]`, `/ids/wip`,
  `/ids/wip/[slug]`, `/ids/upload`, `/kontakt`, `/impressum`, `/datenschutz`,
  `robots.txt`, `sitemap.xml`.
- **Ehrliche Inhalte:** keine erfundenen Fakten; offene Punkte als `[NEEDS INPUT]`.
- `npm run lint` ✓, `npm run build` ✓ (33 Routen). Deployed auf Vercel
  (`skeepz/landingpage`, Produktion `landingpage-skeepz.vercel.app`).

## Offen / [NEEDS INPUT]
- [ ] Kontakt-E-Mail + Socials (`siteConfig.contactEmail`, `socials`)
- [ ] Finale Lizenz-/Rechtehinweise („FREE" ist keine vollständige Zusage)
- [ ] Impressum + Datenschutz-Inhalte (DE)
- [ ] Eigene Domain
- [ ] Verifizierbare BPM/Key/Genre optional pro Beat
- [ ] a11y-Verify: `npx html-validate`, `npx pa11y`, axe, Browser-Matrix
- [ ] Echte WIP-/Portfolio-Inhalte; „Über mich"
- [ ] Alte `unfinishedTracks`-Phase-1-Seite (`/ids/[slug]`) ggf. entfernen

## Bekannte Probleme
- Node nur unter `C:\Program Files\nodejs`; PowerShell blockt einige Skripte.
- Next-Warnung: Font-Fallback für `Big Shoulders` nicht generierbar (nicht blockierend).
- `IDS_UPLOAD_TOKEN` bleibt als Fallback neben `VERFIZIERUNG` gesetzt.
- Kein Git-Push (keine GitHub-Auth); Deploy per Vercel CLI.

## Nächste Schritte
1. `[NEEDS INPUT]` füllen (Kontakt, Recht, Lizenz, Domain).
2. a11y/Perf-Verify + kurzer Code-Review.
3. Ersten echten WIP hochladen und Playlist-/Share-Flow prüfen.
4. Optional: eigene Domain verbinden.
