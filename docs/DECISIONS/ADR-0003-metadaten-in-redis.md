# ADR-0003: Metadaten in Redis statt Blob

- **Status:** Accepted
- **Datum:** 2026-12-19

## Kontext

Das Hobby-Kontingent von Vercel Blob (2.000 Advanced Operations, 10.000 Simple Operations pro Monat) war aufgebraucht: Fast jeder Seitenaufruf las mehrere kleine JSON-Dateien (`site/*.json`, je Track eine `meta.json`) am Cache vorbei (`useCache: false`), dazu kam ein `list()` für die Stash-Liste. Bots und Vorschaubilder zählten mit. Vercel sperrte den Store für 30 Tage (bis etwa 13.01.), der Stash zeigte „Nicht erreichbar“. Upstash Redis ist schon mit dem Projekt verbunden (Hörzähler), kostenlos (500.000 Befehle pro Monat) und braucht kein SDK.

## Entscheidung

Alle kleinen JSON-Daten wandern nach Upstash Redis (REST, `src/lib/kv.ts`): Track-Meta (`wip:meta:<id>`), Index (`wip:index`), Links (`share:<token>`), Tapes (`tape:<id>`, `tape:index`), `site:now`, `site:upcoming`, `site:beat-meta`, `site:beats-cache`. Blob behält nur Audio (inklusive Versionen) und Anhänge; Blob-Pfade bleiben unverändert. Bestandsdaten werden beim ersten Lesen per Rückfall übernommen (`src/lib/json-store.ts`) oder einmalig per `POST /api/ids/migrate`. Redis-Fehler und Blob-Fehler werden geworfen, damit „Nicht erreichbar“ nie als „Noch leer“ erscheint. Gelöschtes bekommt einen Grabstein, damit alte Blob-Dateien nichts wiederherstellen.

## Konsequenzen

**Positiv**

- Ein normaler Seitenaufruf braucht keine Blob-Operation mehr; die Stash-Liste kommt aus Index und `MGET`.
- Kosten bleiben 0 €, kein neuer Dienst, keine neue Abhängigkeit.

**Negativ**

- Redis ist jetzt für die Metadaten der Single Point of Failure; das Free-Kontingent (500.000 Befehle) kann bei sehr viel Verkehr knapp werden.
- Bestandsdaten liegen bis zur Übernahme nur im Blob; solange der Store gesperrt ist, sind sie nicht lesbar.
- Audio-Upload und -Wiedergabe hängen weiter an Blob (Übertragung 10 GB pro Monat).

## Alternativen

- **Weiter Blob mit Cache:** Lesezugriffe bleiben schwer vorhersagbar, `list()` bleibt eine Advanced Operation.
- **Cloudflare R2 für alles:** größeres Kontingent, kann aber eine hinterlegte Karte verlangen; als spätere Option für das Audio offen.
