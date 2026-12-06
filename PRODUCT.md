# PRODUCT.md — skeepz / Beatspage

Stand: 2026-12-05 · Arbeitstitel: **Beatspage** · Anzeigename: **skeepz**

## Produkt / Angebot
Persönliche **Beat-Portfolio-Website** (kein Beatstars-Klon): fertige Beats hörbar,
unfertige Work-in-Progress-Tracks über direkten Link teilbar.
Privates Hobbyprojekt, ausdrücklich nicht kommerziell: keine Anfragen, keine Lizenzvermarktung.

## Zielgruppen / Jobs
- **Kollaboratoren / Producer:** WIP hören (direkter Link), Feedback geben.
- **Fans:** hören, Kanal entdecken.

## Kern-Tasks
1. Beat hören (Start + /beats + /beats/[slug]).
2. WIP-Track hören + Link teilen (/stash, /stash/wip/[slug]).
3. Zum YouTube-Kanal wechseln.

## Fakten vs. Annahmen
- **Fakt:** Fertige Beats liegen auf YouTube-Kanal `@Skeepz`; Snapshot aus öffentlichem RSS.
- **Fakt:** Titel/Datum/Video-ID/Thumbnail stammen aus dem Feed; **keine** BPM/Key/Genre erfunden.
- **Fakt:** „FREE" im Titel = so benannt; **keine** vollständige Lizenz-Zusage.
- **Offen:** eigene Domain.
- **Fakt:** WIP-Upload und Playlist unter `/stash` (docs/IDS_UPLOAD.md).

## Non-Goals (Phase 1)
Kein Cart/Kasse, kein Public-Upload durch Dritte, keine Accounts, kein Kommentar/Rating,
keine Lizenz-Automatisierung, kein eigenes Waveform-SaaS, kein Kontaktformular-Backend.

## Content-Gaps
- [NEEDS INPUT] echte WIP-Dateien + Storage (R2/Blob), eigene Domain, „Über mich"-Text.
- [NEEDS INPUT] optional BPM/Key/Genre pro Beat, sofern verifizierbar.

## Zugänglichkeit
Ziel **WCAG 2.2 AA**. Semantik, Fokus, Kontrast, `prefers-reduced-motion`, Tastatur.

## Erfolg
Beat in <10 s hörbar; WIP-Link teilbar; klar, ehrlich, schnell, barrierearm.
