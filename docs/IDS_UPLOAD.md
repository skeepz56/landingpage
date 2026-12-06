# Work in Progress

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

Titel höchstens 200, Notiz höchstens 1000 Zeichen. Das Passwort wird nirgends im Browser gespeichert.

**Wiedergabe:** `/stash/wip/<id>/audio` reicht Range-Anfragen durch. Download nur, wenn erlaubt.

**Cache:** `meta.json` wird am CDN-Cache vorbei gelesen, Änderungen und Löschungen erscheinen beim
nächsten Aufruf. Audio darf der Browser eines Hörers bis zu 1 Stunde zwischenspeichern.

**Grenzen:** Wird die Seite während eines Uploads geschlossen (es gibt eine Warnung) oder mit einer
fehlgeschlagenen Zeile verlassen, kann eine Audiodatei ohne `meta.json` zurückbleiben. Sie erscheint
nirgends; entfernen im Vercel-Dashboard unter Storage. Rate-Limit gegen Passwort-Raten gibt es nur als
1 s Verzögerung.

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
