# ADR-0001: Next.js als Framework

- **Status:** Accepted
- **Datum:** 2026-12-05

## Kontext

Es soll zuerst eine Landingpage entstehen. Später soll die Seite bei Bedarf um Web-App-Funktionen (Login, Datenbank, API-Routen) erweiterbar sein. Das Hosting soll kostenlos über Vercel Hobby laufen. Der Einstieg soll für eine Person ohne Coding-Erfahrung machbar bleiben.

## Entscheidung

Next.js 16 mit App Router, TypeScript und Tailwind CSS 4. Deployment über Vercel, Versionierung über GitHub.

## Konsequenzen

**Positiv**

- Statische Landingpage und dynamische Web-App im selben Projekt.
- Native Vercel-Unterstützung inklusive Preview-Deployments.
- Spätere Erweiterung um Server Actions, API-Routen, Auth und Datenbank ohne Framework-Wechsel.
- Große Community und viele Beispiele.

**Negativ**

- Mehr Framework-Komplexität als bei reinem HTML/CSS oder Astro.
- Next.js 16 enthält Breaking Changes; vor Änderungen die lokale Doku in `node_modules/next/dist/docs/` prüfen.
- Server-Funktionen unterliegen Vercel-Hobby-Limits.

## Alternativen

- **Astro:** Sehr gut für statische Inhalte, aber für eine spätere Full-Stack-App weniger nahtlos.
- **Vite + React:** Schlank, aber Backend/API müsste separat aufgebaut werden.
- **Reines HTML/CSS/JS:** Minimal, aber für Web-App-Funktionen schnell zu umständlich.
