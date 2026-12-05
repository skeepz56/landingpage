# Work in Progress

| Adresse | Inhalt |
| --- | --- |
| `/ids` | Playlist aller WIP-Tracks |
| `/ids/wip/<id>` | Link zu einem Track (zum Verschicken) |
| `/ids/upload` | Upload mit Passwort |

**Sichtbarkeit:** nicht indexiert (`noindex` als Meta-Tag und Header), aber nicht privat. Wer die
Adresse kennt, sieht und hört alles; die Startseite zeigt außerdem den neuesten Track.

**Upload:** `POST /api/ids/upload` prüft das Passwort und stellt ein Token aus, der Browser lädt
direkt in den privaten Blob-Store (bis 200 MB), danach speichert `PUT` die `meta.json` samt
vorberechneter Waveform. Keine Datenbank: `ids/wip/<id>/{audio.<ext>,meta.json}`.

**Wiedergabe:** `/ids/wip/<id>/audio` reicht Range-Anfragen durch. Download nur, wenn beim Upload erlaubt.

**Noch nicht vorhanden:** Löschen/Umbenennen (aktuell im Vercel-Dashboard unter Storage).
Rate-Limit gegen Passwort-Raten gibt es nur als 1 s Verzögerung.
