# Stash (Work in Progress)

> Benennung: Die Seiten heißen `/stash` (früher `/ids`, alte Adressen leiten dauerhaft um). Die API-Routen bleiben bewusst unter `/api/ids/...` und die Blob-Pfade unter `ids/...` (nicht umbenennen: Bestandsdaten). Der Dateiname dieser Doku ist ebenfalls historisch.

| Adresse | Inhalt |
| --- | --- |
| `/stash` | Playlist der sichtbaren WIP-Tracks |
| `/stash/wip/<id>` | Link zu einem Track (zum Verschicken) |
| `/s/<token>` | persönlicher Link zu einem Track (siehe unten) |
| `/stash/upload` | Upload und Verwaltung mit Passwort |

**Sichtbarkeit je Track:** „In der Playlist zeigen“ (`listed`, Standard an; Tracks ohne das Feld
gelten als sichtbar) oder „nur per Link“. Versteckte Tracks fehlen auf `/stash` und der Startseite;
Link und Audio funktionieren weiter. Für Besucherlisten immer `listPublicWip()` benutzen,
`listWip()` enthält alles und ist nur für den Besitzer.

**Nicht privat:** `/stash` ist nicht indexiert (`noindex` als Meta-Tag und Header). Wer den Link zu
einem Track kennt, sieht und hört ihn, auch wenn er „nur per Link“ ist.

**Upload (mehrere Dateien):** Auswählen oder hineinziehen, eine Zeile pro Datei. Die Dateien laufen
nacheinander; erst dann wird eine Datei gelesen. `POST /api/ids/upload` prüft das Passwort und stellt
ein Token aus, der Browser lädt direkt in den privaten Blob-Store (bis 200 MB), danach speichert
`PUT` die `meta.json` samt vorberechneter Waveform. Keine Datenbank:
`ids/wip/<id>/{audio.<ext>,meta.json}`.

- Jede Zeile hat eine feste Kennung. „Erneut versuchen“ überschreibt denselben Pfad; liegt das Audio
  schon im Speicher, werden nur die Angaben gespeichert. `PUT` ist wiederholbar und behält `uploadedAt`.
- „Entfernen“ bei einer fehlgeschlagenen Zeile löscht die Reste (`DELETE …?verwaist=1`, nie einen
  fertig gespeicherten Track).
- Bei falschem Passwort hält die Warteschlange an, andere Fehler betreffen nur die eine Datei.
- Ob eine Datei gültig ist, wird an Endung, Größe und Lesbarkeit geprüft. Kann der Browser sie nicht
  dekodieren (z. B. AIFF), wird sie ohne Waveform hochgeladen.

**Verwaltung** (alle nur mit `Authorization: Bearer <Passwort>`):

| Aufruf | Wirkung |
| --- | --- |
| `GET /api/ids/tracks` | alle Tracks, ohne Waveform und Speicherpfade |
| `PATCH /api/ids/tracks/<id>` | `title`, `notes`, `download`, `listed`; `uploadedAt` und Waveform bleiben |
| `DELETE /api/ids/tracks/<id>` | löscht Audio und `meta.json` |

`PATCH` nimmt zusätzlich `status`, `releasedVideoId`, `lyrics`, `credits`, `markers` (siehe „Status, Lyrics, Credits, Marker“).
Titel höchstens 200, Notiz höchstens 1000 Zeichen. Das Passwort wird nirgends im Browser gespeichert.

**Wiedergabe:** `/stash/wip/<id>/audio` reicht Range-Anfragen durch. Download nur, wenn erlaubt.
Optional `?v=<n>` wählt eine Version, ohne Angabe läuft die aktuelle. Zugriffsregeln (offener Link, `?k=`, Download) gelten für alle Versionen gleich.

**Cache:** `meta.json` wird am CDN-Cache vorbei gelesen, Änderungen und Löschungen erscheinen beim
nächsten Aufruf. Audio darf der Browser eines Hörers bis zu 1 Stunde zwischenspeichern.

**Grenzen:** Wird die Seite während eines Uploads geschlossen (es gibt eine Warnung) oder mit einer
fehlgeschlagenen Zeile verlassen, kann eine Audiodatei ohne `meta.json` zurückbleiben. Sie erscheint
nirgends; entfernen im Vercel-Dashboard unter Storage. Rate-Limit gegen Passwort-Raten gibt es nur als
1 s Verzögerung.

## Versionen

Ein Track kann mehrere Audio-Versionen haben. Hörer sehen standardmäßig die aktuelle; bei mehr als einer Version
klappt unter dem Player eine Liste „Versionen (n)“ auf (Nummer, Datum, Notiz), ein Klick spielt die Version mit ihrer
Waveform. Auf `/stash` erscheint nur die aktuelle Version (Badge `v3`). Der Hörzähler bleibt pro Track.

**Datenmodell** (`ids/wip/<id>/meta.json`):

- `versions: [{ n, path, format, uploadedAt, note?, duration?, waveform?, sizeBytes? }]` (älteste zuerst), `current: n`,
  `lastN` (höchste je vergebene Nummer: eine gelöschte Nummer wird nie wiederverwendet, sonst könnte ein Browser-Cache
  altes Audio liefern).
- Die Felder `format`, `duration`, `waveform`, `sizeBytes` oben in der `meta.json` spiegeln die **aktuelle** Version
  (Player, Vorschaubild und Listen lesen sie so weiter). `uploadedAt` oben bleibt das Datum des Tracks (erste Version,
  Sortierung); für Hörer meldet `toPublicTrack` das Datum der aktuellen Version.
- Pfade: v1 liegt wie bisher bei `ids/wip/<id>/audio.<ext>`, alle weiteren bei `ids/wip/<id>/v<n>/audio.<ext>`.
  `path` wird mit gespeichert; `openWipAudio` braucht dann kein `list()` mehr.
- **Rückwärtskompatibel:** Tracks ohne `versions` werden beim Lesen (`parseMeta` in `src/lib/wip-meta.ts`) als v1 aus
  den Feldern oben gelesen, `current = 1`, `path` unbekannt. Für diese v1 sucht die Wiedergabe den Pfad einmal per
  `list()` (pro Serverinstanz gemerkt, Rückfall für ältere Endungen wie `.wave`); beim Hochladen der nächsten Version wird
  er mitgeschrieben. Keine Migration nötig. Pfade werden nur übernommen, wenn sie exakt zu Slug, Nummer und Format passen.
- `deleteWip` löscht alle Versionen (Ordner-Präfix).

**Besitzer** (Passwort wie oben): In der Verwaltung hat jeder Track „Versionen“ mit Upload (Datei, Notiz bis 200 Zeichen;
die Waveform wird im Browser berechnet), „Zur aktuellen machen“ und „Löschen“ (nicht die aktuelle, nie die letzte).

| Aufruf | Wirkung |
| --- | --- |
| Upload-Token `POST /api/ids/upload` | zusätzlich erlaubt: `ids/wip/<id>/v<n>/audio.<ext>` (n 2–999, Track muss existieren) |
| `PUT /api/ids/upload` mit `{ slug, format, version: n, note?, duration?, waveform? }` | hängt die Version an, `current = n`; wiederholbar. Antwort `{ track }` |
| `PATCH /api/ids/tracks/<id>/versions/<n>` | `{ current: true }` und/oder `{ note }` |
| `DELETE /api/ids/tracks/<id>/versions/<n>` | löscht Audio und Eintrag; 409 bei aktueller oder letzter Version |
| `GET /api/ids/tracks` | je Track `versions` (ohne Waveform), `current`, `nextVersion` |

Ändern gleichzeitig zwei Tabs dieselbe `meta.json`, gewinnt der letzte Schreibzugriff (wie bei den Links, nicht abgesichert).

## Status, Lyrics, Credits, Marker

Zusätzliche Felder in `meta.json`, alle optional und rückwärtskompatibel (fehlt ein Feld, gilt der Standard; keine Migration):

| Feld | Bedeutung |
| --- | --- |
| `status` | `idee`, `arbeit` (Standard), `mix`, `fertig`, `released` |
| `releasedVideoId` | 11-stellige YouTube-ID; bei `released` zeigt der Track „Zum Beat“ (`/beats/v/<id>`), und `/beats/<slug>` verweist auf die frühe Version, wenn der Track öffentlich ist (`listed` und `openLink`) |
| `lyrics` | Text, höchstens 5000 Zeichen |
| `credits` | `[{ rolle, name }]`, höchstens 10, je Feld höchstens 60 Zeichen |
| `markers` | `[{ t, label }]`, höchstens 20, `t` in Sekunden (0 bis 86400), Label höchstens 40 Zeichen; wird nach `t` sortiert |

Eingaben (`PATCH /api/ids/tracks/<id>`) werden streng geprüft (400 bei Fehlern, nie stilles Kürzen); leere Werte (`""`, `[]`) entfernen das Feld.
Gespeichertes wird nachsichtig gelesen (Ungültiges fällt weg). Im Track-Manager: Credits eine Zeile je Eintrag „Rolle: Name“,
Marker „1:24 Drop“. Lyrics und Credits gehen nur an Einzelseiten (nicht in die Playlist); Marker, Status und die 60-Punkte-Sparkline (`spark`, aus der Waveform
berechnet, nicht gespeichert) gehen in jede Liste. Statusfilter auf `/stash` liegt in der Adresse (`?status=mix`).

## Gerade dran

Karte auf der Startseite im Hero-Bereich, gepflegt im Upload-Bereich („Gerade dran“). Privater Blob `site/now.json`:
`{ text (höchstens 120 Zeichen), bpm? (40–300), slug? (Stash-Track als Snippet-Link, nur sichtbar, wenn der Track öffentlich ist), hidden, updatedAt }`.
Lesen mit `"use cache"` und Tag `now` (`src/lib/now-storage.ts`), Speichern löscht den Tag. Ohne Eintrag oder bei `hidden` erscheint keine Karte.

| Aufruf | Wirkung |
| --- | --- |
| `GET /api/ids/now` | aktueller Stand, immer frisch (nur Besitzer) |
| `PUT /api/ids/now` | `{ text, bpm?, slug?, hidden? }` speichert (400 bei ungültigen Angaben) |

## Beat-Angaben

Gepflegt unter `/stash/upload/beats` (gleicher Passwort-Flow). Privater Blob `site/beat-meta.json`:
`{ [videoId]: { bpm? (40–220), key? (feste Liste, z. B. "A Moll", "C# Dur"), moods? (höchstens 5 aus src/content/stimmungen.ts),
series? (höchstens 40 Zeichen), collaborators? (höchstens 5, { name, url? nur https }) } }`. Leere Felder fehlen und werden nicht angezeigt.
Lesen mit `"use cache"` und Tag `beat-meta` (`src/lib/beat-meta-storage.ts`); `getBeats()` legt die Angaben über die Beats.
BPM-Rückfall bleibt `src/content/bpm.ts`. Ein Speichern = ein Blob-Schreibvorgang (liest die Map, ändert einen Beat, schreibt zurück).

| Aufruf | Wirkung |
| --- | --- |
| `GET /api/ids/beat-meta` | alle Angaben, immer frisch (nur Besitzer) |
| `PUT /api/ids/beat-meta` | `{ id, entry }` setzt die Angaben eines Beats; leerer `entry` löscht (400 bei ungültigen Angaben) |

## Demnächst

Angekündigte Releases, gepflegt im Upload-Bereich. Privater Blob `site/upcoming.json`: `{ items: [{ id, name (höchstens 60), date (ISO), slug? }] (höchstens 10), updatedAt }`.
Lesen mit `"use cache"` und Tag `upcoming` (`src/lib/upcoming-storage.ts`). Startseite: Karte mit Countdown zum nächsten Termin. Abgelaufen:
existiert ein Beat mit gleichem Namen, steht ein Link da (bis 30 Tage nach dem Termin), sonst verschwindet der Eintrag.

| Aufruf | Wirkung |
| --- | --- |
| `GET /api/ids/upcoming` | aktueller Stand, immer frisch (nur Besitzer) |
| `PUT /api/ids/upcoming` | `{ items }` ersetzt die Liste (400 bei ungültigen Angaben) |

## RSS

`/feed.xml` (RSS 2.0): neueste Beats (Detailseiten) und öffentliche Stash-Tracks (`listed` und `openLink`), neueste zuerst, höchstens 40 Einträge,
Cache-Header `s-maxage=3600`. Fällt der Speicher aus, enthält der Feed nur die Beats. `<link rel="alternate">` im Layout, Link im Footer.

## Persönliche Links

`/s/<token>` spielt einen Track ab, ohne dass die offene Adresse bekannt sein muss. Pro Person ein Link:
Name (höchstens 60 Zeichen), Ablaufdatum (optional, in der Zukunft), Download an/aus, jederzeit widerrufbar.
Ungültig, abgelaufen, widerrufen oder unbekannt zeigt dieselbe Seite „Link abgelaufen“. Die Seite ist `noindex`,
ohne Referrer und nicht in Vercel Analytics. Beim Spielen hängt der Player `?k=<token>` ans Audio.

**Datenmodell** (keine Datenbank, Tokens = 128 Bit `base64url`, 22 Zeichen, nie geloggt):

- `ids/shares/<token>.json`: `{ slug, label, createdAt, expiresAt | null, download, revoked }`
- Index je Track: Feld `shares: string[]` in `ids/wip/<id>/meta.json`. So braucht der Besitzer kein teures `list()`,
  Lesen = `meta.json` + je Link eine Datei. Anlegen schreibt erst den Link, dann den Index; Löschen entfernt beides.
  Löscht man den Track, gehen seine Links mit. Gleichzeitiges Bearbeiten (Besitzer in zwei Tabs) kann einen Indexeintrag überschreiben, bewusst nicht abgesichert.
- `openLink` (Standard `true`, fehlendes Feld = an): bei `false` liefern `/stash/wip/<id>` und sein Vorschaubild 404 bzw. das allgemeine Bild,
  der Track fehlt in `listPublicWip()`. Das Audio unter `/stash/wip/<id>/audio` geht dann nur mit gültigem `?k=` für genau diesen Track.
  Mit gültigem Token entscheidet das Download-Flag des Links, sonst das des Tracks.

**Besitzer-Routen** (Passwort wie oben):

| Aufruf | Wirkung |
| --- | --- |
| `GET /api/ids/tracks/<id>/shares` | Links des Tracks mit `status` (`aktiv`, `abgelaufen`, `widerrufen`) |
| `POST /api/ids/tracks/<id>/shares` | `{ label, expiresAt?, download? }` legt einen Link an |
| `PATCH /api/ids/shares/<token>` | `{ revoked: boolean }` widerruft oder aktiviert wieder |
| `DELETE /api/ids/shares/<token>` | löscht Link und Indexeintrag |
| `PATCH /api/ids/tracks/<id>` | zusätzlich `openLink` |
| `GET /api/ids/stats` | Hörzahlen aller Tracks und Links (`connected: false` ohne Upstash) |

Widerruf wirkt sofort für die Seite; bereits laufendes Audio kann der Browser bis zu 60 s aus dem Cache spielen.

## Hörzähler

Anonym, ohne Cookies und ohne IP-Speicherung, über die Upstash-Redis-REST-API (`fetch`, keine Abhängigkeit,
`src/lib/stats.ts`). Der WIP-Player meldet per `sendBeacon` an `POST /api/stash/listen` (`{ slug, k?, m }`,
`m` = `start`, `25`, `50`, `75`, `100`; Antwort 204, bei falschen Angaben 400, über 30 Anfragen pro Minute 429).
Sprünge (Seek) zählen keinen Meilenstein; ein Besitzer-Ausschluss gibt es nicht.

- `stats:<id>` und bei persönlichem Link zusätzlich `stats:share:<token>`: Hash mit `plays`, `p25`, `p50`, `p75`, `p100`, `last` (ISO)
- Rate-Limit: `rl:<sha256(Tag|Geheimnis|IP)>:<Minute>`, läuft nach 120 s ab; die IP selbst wird nie gespeichert
- Der Token im Aufruf wird nur im Format geprüft (kein Blob-Zugriff je Meldung); erfundene Tokens erzeugen höchstens unbenutzte Zähler

**Einrichten:** Vercel → Storage → Upstash for Redis zum Projekt `landingpage` hinzufügen, danach Redeploy.
Gelesen werden `KV_REST_API_URL`/`KV_REST_API_TOKEN` oder `UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN`.
Fehlen beide, sind alle Zähler-Funktionen ohne Wirkung und die Verwaltung zeigt „Hörzähler nicht verbunden“.
Redis-Fehler werden mit kurzem Timeout (2 s) geschluckt und nur als Meldung ohne Tokens geloggt.
