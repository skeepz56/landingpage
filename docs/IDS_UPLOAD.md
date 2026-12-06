# Work in Progress

| Adresse | Inhalt |
| --- | --- |
| `/stash` | Playlist der sichtbaren WIP-Tracks |
| `/stash/wip/<id>` | Link zu einem Track (zum Verschicken) |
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
