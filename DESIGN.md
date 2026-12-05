# DESIGN.md: skeepz

## Richtung
"Wrapped 2026"-Energie: dunkle Bühne, flache Neonflächen, topografische Höhenlinien, kondensierte
Kursiv-Typo, audiobezogene Formen. Eigenständig, keine Spotify-Assets.

## Regeln
- Farben als Tokens in `src/app/globals.css`: bg, surface, ink, muted, periwinkle, lime, coral, magenta.
- Farbblöcke (`.block-*`) sind flach mit dunkler Schrift. Keine Verlaufstexte, Glows oder Glas-Effekte.
- `.contours` legt `public/contours.svg` als Maske in Textfarbe unter eine Fläche.
- Überschriften ohne Kicker/Eyebrow darüber.
- Schriften: Big Shoulders (Display), Schibsted Grotesk (Text), JetBrains Mono (Zeiten, Daten).
- Icons nur aus `src/components/icons.tsx`.

## Player
Durchgehende Waveform aus 1200 Werten: außen überwiegend Bassband (Kicks, 808) mit Gesamtpegel, innen ein ruhiger Kern; die Dynamik wird gespreizt, damit laute Master nicht als Block erscheinen. Gespielt lime, offen gedämpft,
Hover periwinkle mit Zeitmarke. Klick/Ziehen springt, Pfeile ±5 s, Bild auf/ab ±15 s, K/Leertaste
Play, M Mute. Playlist darunter, nächster Track läuft automatisch.

## Zugänglichkeit
Ziel WCAG 2.2 AA: sichtbarer Fokus, Ziele ab 44 px, `prefers-reduced-motion`, 320 px ohne Querscrollen.
