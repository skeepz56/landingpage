# DESIGN.md: skeepz

## Richtung
Wrapped-2026-Stimmung, edgy statt klinisch: warmes Schwarz, Wärmebild-Wellen, Filmkorn, breite
schwere Typo, leuchtende Ränder um große Wörter, harte Kanten. Eigenständig, keine Spotify-Assets.

## Regeln
- Farben als Tokens in `src/app/globals.css`: bg, surface, ink, muted, periwinkle, lime, peach, ice.
- Schriften: Dela Gothic One (Display, Knöpfe), Schibsted Grotesk (Text), JetBrains Mono (Zeiten, Daten).
- `.thermal` (dunkler Kern, violetter Halo) nur für Seitentitel (auch 404 und Name eines geteilten WIP-Tracks),
  Hero-Titel, Fußzeilen-Name, die großen Jahreszahlen auf `/story` und `/wrapped/[jahr]` sowie den Titel im Visualizer; dazu „Noch leer“ im leeren Stash als eisblaue Variante (`.thermal-ice`, kalte flache Wellenlinie darunter).
- Abschnitte der Startseite unterscheiden sich: Tape-Bänder als Trenner (nur an dieser einen Stelle; daneben nur als Mini-Tape, s. u.),
  „Stash“ groß in Peach.
- Beat-Cover bleiben unverfärbt: kein Wärmebild- oder Farbfilter.
- `LightField` (WebGL, 0,4-fache Auflösung) liegt hinter allem; Mitte bleibt dunkel für Text.
- Flächen: `.panel` / `.player`, `.halo` für das wichtigste Element einer Seite. Radius 0,3–0,5 rem.
- Überschriften ohne Kicker/Eyebrow darüber. Icons nur aus `src/components/icons.tsx`.
- Texte nur in `src/content/texte.ts`.
- Stash ist ein eigener Raum in Peach: `data-zone="stash"` am `main` von `/stash` und `/stash/wip/*` verschiebt
  Halo, `.thermal` und Player-Akzent (Play-Knopf, aktive Zeile, Equalizer) von Violett/Lime nach Peach.
- Tape-Schnipsel (`.tape-note`, schräges Peach-Klebeband) auch für „NEU“, „KOPIERT“ und den „nicht weitergeben“-Hinweis
  am Player; Tape-Bänder als Trenner bleiben nur auf der Startseite. Einzige weitere Form: das FREE-Badge der Beat-Karten
  als kleines schräges Lime-Mini-Tape (`.tape-note.tape-lime`).
- Ladeplatzhalter: `.skeleton` (Wärmeverlauf zieht durch, statisch bei reduzierter Bewegung).
- Vorschaubilder (`opengraph-image`) je Stash-Track und Beat, `icon`/`apple-icon` und `manifest` per ImageResponse.

## Effekte
- Alle Bewegung aus bei `prefers-reduced-motion` und bei ausgeschaltetem „Effekte“ (`data-still` am `html`). CSS zuerst
  (`animation-timeline`, `@starting-style`, View Transitions), JS nur wo nötig; nie pro Frame die React-Liste rendern.
- Seitenwechsel: Wärme-Wipe als Root-View-Transition (~300 ms): alte Seite kühlt von unten nach oben aus (Maske, heller), die neue
  glüht aus Schwarz auf. Kopfzeile und Mini-Leiste haben eigene Gruppen und bleiben stehen; Cover/Name-Morph läuft daneben.
- Wortmarke heizt bei Hover/Fokus auf (`--heat`), Kopfzeile wird ab ~80 px Scroll kompakter und dunkler (`scroll()`-Timeline,
  feste Mindesthöhe, kein Layoutsprung). Sektionsüberschriften der Startseite heizen per `view()`-Timeline auf (Stash in Peach).
- Hero: gestaffeltes Intro (`.intro`, 60 ms Abstand, `@starting-style`), Play-Badge atmet (4 s) bis zum ersten Play.
- Tapes: Hover bremst auf ~20 % und lässt den Namen unter dem Zeiger als Thermal-Outline leuchten (rein visuell, aria-hidden).
- Beats-Liste: Filterergebnisse blenden ein (nur erste 24 Karten, nur nach einer Filteränderung), automatisches Nachladen am
  Listenende mit Wärmestrich (Knopf „Mehr laden“ bleibt), Zufalls-Beat als Thermal-Scan (~400 ms, bei reduzierter Bewegung direkter Sprung).
- Detailseite: Nachbar-Beats mit kleinem Cover (`beat-cover-*`-Morph) und Foil-Glanz (Cover bleibt darüber, unverfärbt),
  großer Equalizer neben dem Datum. Karten: einmaliger Glanz-Sweep bei Touch (kein Kippen).
- Startseite oben: Titel als Wärmekamera (`hero-title.tsx`); ohne JavaScript/Canvas steht die Leuchtschrift.
- Beat-Karten: Thermal-Foil (Kippen, Glanz, Schein bei Zeiger/Fokus), nie während das Video geladen ist.
- Cover und Name wandern per View Transition zur Detailseite (Links mit `prefetch`; Zurück-Taste ohne Animation).
- Waveform: beim ersten Zeichnen (neue Daten) wächst die Hüllkurve in ~500 ms aus der Mittellinie; der Playhead leuchtet (Canvas
  `shadowBlur` nur dort) und skaliert im React-Modus leicht mit `--beat`; Hover-Zeit im Thermal-Stil (`.wave-time`). Alles aus bei
  reduzierter Bewegung und „Effekte“ aus (`effects.still()`). Marker sind kleine Ticks, die klickbare Kapitelliste steht darunter.
- Stash-Playlist: Mini-Waveform (`Spark`, 60 Punkte, serverseitig aus der Waveform heruntergerechnet) rechts neben dem Titel,
  grau im Ruhezustand, bei Hover/Fokus/aktiv im Wärmeverlauf.
- Schalter „Effekte“ in der Kopfzeile friert alle Dauerbewegung ein (localStorage `skeepz:effekte`).
- Über einem laufenden YouTube-iframe liegt nie Korn, Filter oder Overlay.
- Video-Lautstärke: eigene Leiste (`video-volume.tsx`, Stumm-Knopf + Regler) unter dem iframe, nie darüber, nur solange das Video geladen ist; gleiche Lautstärke wie der Stash-Player (`skeepz:wip-volume`), `useVideoBridge` gleicht sie per postMessage mit YouTube ab. Auf iOS nur der Stumm-Knopf. M nur mit Fokus in der Leiste.
- Es läuft immer nur eine Quelle (ein Video, ein WIP-Track oder der A/B-Vergleich; ein Start beendet den anderen).

## Katalog, Radio, Visualizer, Rückblick
- Tempo, Tonart und Stimmungen stehen dezent in Mono (`BeatFacts`), nur wenn gepflegt. Filter-Auswahlen zeigen nur Werte, die vorkommen.
- Radio: `radio.ts` hält die gemischte Reihenfolge; die Leiste `.radio-bar` (Stil wie die Mini-Leiste) enthält das Embed neben „Nächster“ und „Stopp“,
  nie darüber. Ein Radio-Beat gehört der Leiste: seine Karte zeigt nur das Cover (`playback` kennt `radio`). Startet ein WIP-Track oder ein Klick auf
  eine Karte, endet das Radio.
- Visualizer (`/visualizer`, noindex): zweite `LightField`-Instanz (`stage`) füllt die Bühne und liest `--beat`/`--hue` vom globalen Lichtfeld; der
  Ring (`wave-ring.tsx`, Canvas) folgt `--beat` (WIP: Balken aus der gespeicherten Waveform an der Position; YouTube: ruhige Form, Atmen im Beat). Bei reduzierter
  Bewegung oder „Effekte“ aus einmal gezeichnet. Das YouTube-Video liegt in der Ecke neben den Knöpfen, nie unter einem Overlay. Vollbild nur per Knopf.
- Rückblick: Scroll-Snap-Folien mit `proximity` (nie `mandatory`), große Zahlen in den Akzentfarben; nur echte Daten, fehlende Folien entfallen.
- Kopfzeile: unter 26 rem entfällt „Start“ (die Wortmarke führt nach Hause), damit Story/About Platz haben.
- Kürzel `/` fokussiert die Suche auf `/beats` (gleiche Regeln wie `?`, J, L: nicht beim Tippen, abschaltbar).

## Tastatur und Ton
- Seiten-Kürzel (WCAG 2.1.4, abschaltbar im Dialog und per Footer-Knopf „Kürzel“, localStorage `skeepz:kuerzel`): `?` öffnet die
  Kürzel-Übersicht (native `<dialog>`, Esc, Tab-Falle, kein Weichzeichner, nie über einem laufenden Video), J/L springen auf der
  Beat-Detailseite zum vorherigen/nächsten Beat, auf Touch wischen (Alternative: die Nachbar-Links). Nicht beim Tippen.
- Die Liste der Player-Kürzel kommt aus `PLAYER_SHORTCUTS` (`player-provider.tsx`); sie gelten weiter nur mit Fokus im Player.
- Klick-Töne: Opt-in (Standard aus, `skeepz:ton`), synthetischer Tape-Tick per Web Audio (`src/lib/sound.ts`, kein Asset) beim
  Link-Kopieren und Umschalten von React/Effekte; nie während Video oder Stash-Track laufen.

## React-Modus
Schalter in der Kopfzeile; geht beim ersten Abspielen an, außer er wurde schon bewusst aus- oder
eingeschaltet. Nie dunkler als im Ruhezustand. Der Puls (`--beat` 0–1, `--hue`) wird beim WIP-Track aus der gespeicherten Waveform (Bassband) an `audio.currentTime` abgeleitet, nicht live analysiert: `reactive.ts` nutzt bewusst kein `createMediaElementSource`, damit iOS bei gesperrtem Bildschirm weiterspielt. Ohne gespeicherte Waveform kein Puls.
YouTube gibt keinen Ton heraus: dort pulsiert die Seite im Tempo aus den Beat-Angaben (`site/beat-meta.json`, Rückfall `src/content/bpm.ts`),
ohne Eintrag nur langsames, weiches Schwellen. Kein Stroboskop;
bei `prefers-reduced-motion` nur Farbwechsel, kein Pulsieren.

## Player
Durchgehende Waveform aus 1200 Werten: außen überwiegend Bassband (Kicks, 808) mit Gesamtpegel,
innen ein ruhiger Kern; Dynamik gespreizt, leise Stellen bleiben sichtbar. Gespielt als
Wärmebild-Verlauf. Klick/Ziehen springt, Pfeile ±5 s, Bild auf/ab ±15 s, K/Leertaste Play, M Mute –
nur mit Fokus im Player (`.player`) oder in der Mini-Leiste (`.mini-player`), nicht seitenweit (WCAG 2.1.4).
Ohne gespeicherte Waveform zeigt der Player nur Zeitachse; es wird nie die ganze Datei im Browser analysiert.
Mini-Leiste: Regler mit 44 px Trefferfläche, Seite bekommt `scroll-padding-bottom`, solange sie sichtbar ist. Der Fortschritt ist
ein eigener Regler (`.seek-range`, gespielter Teil im Wärmeverlauf), die Lautstärke bleibt `.volume-range`. Unter 640 px ist die Leiste im
Ruhezustand einzeilig (Titel, Play, Schließen, Wärme-Fortschrittsstreifen); Tippen auf den Titel klappt auf, Wischen nach unten oder der
Einklappen-Knopf (Alternative zur Geste, WCAG 2.5.1) schließt; der Platzhalter passt seine Höhe an.
Stash-Tracks haben einen Status (Label in Playlist und Player, Filter-Chips auf `/stash?status=…`), optional Marker (Kapitel),
Lyrics und Credits (aufklappbar unter dem Einzelplayer).
Playlist darunter, nächster Track läuft automatisch.
A/B-Vergleich (Einzelseite, ab zwei Versionen): zwei `<audio>`-Elemente statt Web Audio, Tasten A/B nur mit Fokus im Player. Tapes (`/t/<id>`) nutzen den Playlist-Player im Stash-Look (Peach, `data-zone="stash"`).

## Zugänglichkeit
Ziel WCAG 2.2 AA: sichtbarer Fokus, Ziele ab 44 px, `prefers-reduced-motion`, 320 px ohne Querscrollen.
