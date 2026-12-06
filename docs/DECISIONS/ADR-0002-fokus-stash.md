# ADR-0002: Fokus auf den Stash

- **Status:** Accepted
- **Datum:** 2026-12-06

## Kontext

Die Seite startete als Beat-Portfolio mit YouTube-Import. Inzwischen steckt der größere Teil der Arbeit im Stash: Upload, persönliche Links, Tapes, Versionen, A/B-Vergleich, Hörzähler. Neue YouTube-Uploads sind kaum geplant, der Katalog ist weitgehend vollständig. Das Hauptinteresse liegt darin, unfertige Tracks privat zu teilen und Feedback zu bekommen.

## Entscheidung

Der Stash ist der Produktschwerpunkt: privates Teilen eigener, noch nicht fertiger Tracks. Die YouTube-Beats bleiben als Archiv online und werden nur gepflegt (Fehler beheben, Angaben ergänzen), aber nicht weiter ausgebaut. Neue Features und Ideen werden zuerst für den Stash gedacht. PRODUCT.md und AGENTS.md spiegeln das.

## Konsequenzen

**Positiv**

- Klare Priorität bei Features und Aufwand.
- Der Stash-Player (Lautstärke, Tastatur, Waveform) setzt die Qualitätslatte; YouTube-Embeds ziehen nach, wo es günstig ist (z. B. gemeinsame Lautstärke).

**Negativ**

- Der Katalog bekommt weniger neue Funktionen; Wartungsaufwand (YouTube-API, Beat-Angaben) bleibt.
- Besucher der Startseite kommen weiterhin über die Beats; die Startseite muss den Stash sichtbar halten.

## Alternativen

- **Beat-Katalog als Schwerpunkt behalten:** passt nicht zur tatsächlichen Nutzung.
- **YouTube-Teil entfernen:** unnötiger Verlust; als Archiv kostet er wenig.
