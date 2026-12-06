<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Projekt

- **Zweck:** Stash zum privaten Teilen unfertiger Tracks, dazu Beat-Archiv mit YouTube-Import (siehe README).
- **Fokus:** Stash (privates Teilen unfertiger Tracks). Feature-Ideen zuerst dort; YouTube-Beats nur Pflege. Siehe PRODUCT.md und ADR-0002.
- **Stack:** Next.js 16.5 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS 4.
- **Package Manager:** npm.
- **Hosting:** Vercel Hobby, Quelle: persönliches GitHub-Repo.

## Commands

- Dev: `npm run dev`
- Build: `npm run build`
- Start: `npm run start`
- Lint: `npm run lint`
- Tests: `npm test` (vitest)

## Struktur

- `src/app/` — Routen (`/stash` = unveröffentlichte Tracks, API unter `/api/ids`)
- `src/components/` — UI, Player
- `src/lib/` — YouTube-Feed, Blob-Speicher, Waveform
- `src/config/site.ts` — zentrale Inhalte: Name, Beschreibung, E-Mail, Navigation

## Konventionen

- Standardmäßig Server Components; `"use client"` nur bei echter Interaktivität.
- Deutsche UI-Texte, semantisches HTML, sichtbare Fokuszustände.
- Tailwind-Klassen direkt im JSX; keine zusätzlichen UI-Libraries ohne Rücksprache.
- Inhalte möglichst in `src/config/site.ts` oder als Datenarray in der Seite pflegen.

## Do not touch

- `node_modules/`, `.next/`
- Die generierten Next.js-Blöcke oben in dieser Datei (werden von `next dev` neu erzeugt).

## Verifikation vor Abschluss

- `npm run lint`
- `npm run build`
- Seite unter `http://localhost:3000` prüfen (Desktop + mobile Breite).
