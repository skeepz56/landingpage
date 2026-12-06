# PRODUCT.md — skeepz / Beatspage

Stand: 2026-12-06 · Arbeitstitel: **Beatspage** · Anzeigename: **skeepz**

## Fokus (ab 2026-12-06)
Der Schwerpunkt der Seite ist der **Stash**: privates Teilen eigener, noch nicht fertiger Tracks (hochladen, Link/Tape an Leute
schicken, die hören rein und geben Feedback). Die YouTube-Beats bleiben als Archiv und werden nur gepflegt; viele neue
YouTube-Uploads sind nicht geplant. Neue Features und Ideen drehen sich vorrangig um den Stash (siehe docs/DECISIONS/ADR-0002-fokus-stash.md).

## Produkt / Angebot
Persönliche **Stash-Seite** zum privaten Teilen unfertiger Tracks (kein Beatstars-Klon), dazu ein Archiv der fertigen
YouTube-Beats (hörbar, nur gepflegt).
Privates Hobbyprojekt, ausdrücklich nicht kommerziell: keine Anfragen, keine Lizenzvermarktung.

## Zielgruppen / Jobs
- **Kollaboratoren / Producer:** WIP hören (direkter Link), Feedback geben.
- **Fans:** hören, Kanal entdecken.

## Kern-Tasks
1. WIP-Track hochladen, Link/Tape teilen, hören und Feedback geben (/stash, /stash/wip/[slug], /s/<token>, /t/<id>).
2. Beat aus dem Archiv hören (Start + /beats + /beats/[slug]); Radio (zufällige Beats am Stück).
3. Zum YouTube-Kanal wechseln.

## Weitere Bereiche
- Katalog mit Filtern (BPM, Tonart, Stimmung, Serie), Serien- und Collab-Seiten (`/beats/serie/[name]`, `/collabs/[name]`).
- `/story` (Zeitleiste), `/wrapped/[jahr]` (Jahresrückblick), Stats-Band auf der Startseite, `/about` (erst sichtbar, wenn Inhalt gepflegt ist).
- `/visualizer` (Vollbild, noindex), Karte „Demnächst“ mit Countdown.
- Pflege nur durch den Besitzer im Upload-Bereich: Beat-Angaben (`/stash/upload/beats`), Demnächst, Gerade dran.

## Fakten vs. Annahmen
- **Fakt:** Fertige Beats liegen auf YouTube-Kanal `@Skeepz`; Snapshot aus öffentlichem RSS.
- **Fakt:** Titel/Datum/Video-ID/Thumbnail stammen aus dem Feed; **keine** BPM/Key/Genre erfunden. BPM, Tonart, Stimmungen, Serie und Collabs
  erscheinen nur, wenn der Besitzer sie gepflegt hat; Statistiken (Stunden, häufigstes Tempo) nur bei vollständiger Datenlage.
- **Fakt:** „FREE" im Titel = so benannt; **keine** vollständige Lizenz-Zusage.
- **Offen:** eigene Domain.
- **Fakt:** WIP-Upload und Playlist unter `/stash` (docs/IDS_UPLOAD.md).

## Non-Goals (Phase 1)
Kein Cart/Kasse, kein Public-Upload durch Dritte, keine Accounts, kein Kommentar/Rating,
keine Lizenz-Automatisierung, kein eigenes Waveform-SaaS, kein Kontaktformular-Backend.

## Content-Gaps
- [NEEDS INPUT] echte WIP-Dateien + Storage (R2/Blob), eigene Domain.
- [NEEDS INPUT] `src/content/about.ts` (Kurzporträt, Setup, „Wie ein Beat entsteht“): leer, Seite blendet Abschnitte aus.
- [NEEDS INPUT] `src/content/timeline.ts` (Handeinträge für /story): leer.
- [NEEDS INPUT] BPM/Tonart/Stimmungen/Serien/Collabs je Beat unter `/stash/upload/beats`, sofern verifizierbar.

## Zugänglichkeit
Ziel **WCAG 2.2 AA**. Semantik, Fokus, Kontrast, `prefers-reduced-motion`, Tastatur.

## Erfolg
Beat in <10 s hörbar; WIP-Link teilbar; klar, ehrlich, schnell, barrierearm.
