# DESIGN.md: skeepz

## Richtung
Wrapped-2026-Stimmung, edgy statt klinisch: warmes Schwarz, Wärmebild-Wellen, Filmkorn, breite
schwere Typo, leuchtende Ränder um große Wörter, harte Kanten. Eigenständig, keine Spotify-Assets.

## Regeln
- Farben als Tokens in `src/app/globals.css`: bg, surface, ink, muted, periwinkle, lime, peach, ice.
- Schriften: Dela Gothic One (Display, Knöpfe), Schibsted Grotesk (Text), JetBrains Mono (Zeiten, Daten).
- `.thermal` (dunkler Kern, violetter Halo) nur für Seitentitel (auch 404 und Name eines geteilten WIP-Tracks),
  Hero-Titel und Fußzeilen-Name.
- Abschnitte der Startseite unterscheiden sich: Tape-Bänder als Trenner (nur an dieser einen Stelle),
  „Stash“ groß in Peach.
- Beat-Cover bleiben unverfärbt: kein Wärmebild- oder Farbfilter.
- `LightField` (WebGL, 0,4-fache Auflösung) liegt hinter allem; Mitte bleibt dunkel für Text.
- Flächen: `.panel` / `.player`, `.halo` für das wichtigste Element einer Seite. Radius 0,3–0,5 rem.
- Überschriften ohne Kicker/Eyebrow darüber. Icons nur aus `src/components/icons.tsx`.
- Texte nur in `src/content/texte.ts`.
- Stash ist ein eigener Raum in Peach: `data-zone="stash"` am `main` von `/stash` und `/stash/wip/*` verschiebt
  Halo, `.thermal` und Player-Akzent (Play-Knopf, aktive Zeile, Equalizer) von Violett/Lime nach Peach.
- Tape-Schnipsel (`.tape-note`, schräges Peach-Klebeband) auch für „NEU“, „KOPIERT“ und den „nicht weitergeben“-Hinweis
  am Player; Tape-Bänder als Trenner bleiben nur auf der Startseite.
- Ladeplatzhalter: `.skeleton` (Wärmeverlauf zieht durch, statisch bei reduzierter Bewegung).
- Vorschaubilder (`opengraph-image`) je Stash-Track und Beat, `icon`/`apple-icon` und `manifest` per ImageResponse.

## Effekte
- Startseite oben: Titel als Wärmekamera (`hero-title.tsx`); ohne JavaScript/Canvas steht die Leuchtschrift.
- Beat-Karten: Thermal-Foil (Kippen, Glanz, Schein bei Zeiger/Fokus), nie während das Video geladen ist.
- Cover und Name wandern per View Transition zur Detailseite (Links mit `prefetch`; Zurück-Taste ohne Animation).
- Schalter „Effekte“ in der Kopfzeile friert alle Dauerbewegung ein (localStorage `skeepz:effekte`).
- Über einem laufenden YouTube-iframe liegt nie Korn, Filter oder Overlay.
- Es läuft immer nur eine Quelle (ein Video oder ein WIP-Track).

## React-Modus
Schalter in der Kopfzeile; geht beim ersten Abspielen an, außer er wurde schon bewusst aus- oder
eingeschaltet. Nie dunkler als im Ruhezustand. Der Puls (`--beat` 0–1, `--hue`) wird beim WIP-Track aus der gespeicherten Waveform (Bassband) an `audio.currentTime` abgeleitet, nicht live analysiert: `reactive.ts` nutzt bewusst kein `createMediaElementSource`, damit iOS bei gesperrtem Bildschirm weiterspielt. Ohne gespeicherte Waveform kein Puls.
YouTube gibt keinen Ton heraus: dort pulsiert die Seite im Tempo aus `src/content/bpm.ts`,
ohne Eintrag nur langsames, weiches Schwellen. Kein Stroboskop;
bei `prefers-reduced-motion` nur Farbwechsel, kein Pulsieren.

## Player
Durchgehende Waveform aus 1200 Werten: außen überwiegend Bassband (Kicks, 808) mit Gesamtpegel,
innen ein ruhiger Kern; Dynamik gespreizt, leise Stellen bleiben sichtbar. Gespielt als
Wärmebild-Verlauf. Klick/Ziehen springt, Pfeile ±5 s, Bild auf/ab ±15 s, K/Leertaste Play, M Mute –
nur mit Fokus im Player (`.player`) oder in der Mini-Leiste (`.mini-player`), nicht seitenweit (WCAG 2.1.4).
Ohne gespeicherte Waveform zeigt der Player nur Zeitachse; es wird nie die ganze Datei im Browser analysiert.
Mini-Leiste: Regler mit 44 px Trefferfläche, Seite bekommt `scroll-padding-bottom`, solange sie sichtbar ist.
Playlist darunter, nächster Track läuft automatisch.

## Zugänglichkeit
Ziel WCAG 2.2 AA: sichtbarer Fokus, Ziele ab 44 px, `prefers-reduced-motion`, 320 px ohne Querscrollen.
