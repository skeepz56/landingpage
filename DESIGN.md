# DESIGN.md: skeepz

## Richtung
Wrapped-2026-Stimmung, edgy statt klinisch: warmes Schwarz, Wärmebild-Wellen, Filmkorn, breite
schwere Typo, leuchtende Ränder um große Wörter, harte Kanten. Eigenständig, keine Spotify-Assets.

## Regeln
- Farben als Tokens in `src/app/globals.css`: bg, surface, ink, muted, periwinkle, lime, peach, ice.
- Schriften: Dela Gothic One (Display, Knöpfe), Schibsted Grotesk (Text), JetBrains Mono (Zeiten, Daten).
- `.thermal` (dunkler Kern, Wärmebild-Halo) nur für Seitentitel, Hero-Zeile und Fußzeilen-Name.
- `LightField` (WebGL, 0,4-fache Auflösung) liegt hinter allem; Mitte bleibt dunkel für Text.
- Flächen: `.panel` / `.player`, `.halo` für das wichtigste Element einer Seite. Radius 0,3–0,5 rem.
- Überschriften ohne Kicker/Eyebrow darüber. Icons nur aus `src/components/icons.tsx`.
- Texte nur in `src/content/texte.ts`.

## React-Modus
Schalter in der Kopfzeile. Der Bass des laufenden WIP-Tracks setzt `--beat` (0–1) und `--hue`.
YouTube gibt keinen Ton heraus: dort pulsiert die Seite im Tempo aus `src/content/bpm.ts`. Weich an- und abklingend, kein Stroboskop;
bei `prefers-reduced-motion` nur Farbwechsel, kein Pulsieren.

## Player
Durchgehende Waveform aus 1200 Werten: außen überwiegend Bassband (Kicks, 808) mit Gesamtpegel,
innen ein ruhiger Kern; Dynamik gespreizt, leise Stellen bleiben sichtbar. Gespielt als
Wärmebild-Verlauf. Klick/Ziehen springt, Pfeile ±5 s, Bild auf/ab ±15 s, K/Leertaste Play, M Mute.
Playlist darunter, nächster Track läuft automatisch.

## Zugänglichkeit
Ziel WCAG 2.2 AA: sichtbarer Fokus, Ziele ab 44 px, `prefers-reduced-motion`, 320 px ohne Querscrollen.
