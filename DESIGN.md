# DESIGN.md — skeepz / Beatspage

## Artdirektion
**„Wrapped 2026"-Energie:** dunkle Bühne, irideszierendes Licht, kondensierte Display-Typo,
große Zahlen, glühende Ränder. Die Referenz ist Stimmung und Bildsprache — **keine
Spotify-Assets, kein Klon**. Kein SaaS-Baukasten, keine erfundenen Zahlen/Testimonials.

**Kernmotive:** Aurora-/Ölfilm-Gradienten, topografische Ringe (Audio-Ripple),
chromatische Kante auf Display-Text, abgerundete Karten mit Gradient-Ring, Pill-Labels.

## Farbe (semantische Tokens, `src/app/globals.css` `@theme`)
- `--color-bg #08070b` · `--color-surface #121018` · `--color-surface-2 #1a1723`
- `--color-line #2b2735` · `--color-line-strong #423c55`
- `--color-ink #f4f0ff` · `--color-muted #a7a2b8`
- `--color-accent #b9b0ff` (Periwinkle) · `--color-accent-2 #d2ff5a` (Lime) ·
  `--color-accent-3 #ff8f7d` (Coral) · `--color-accent-ink #0a0812`
- `--iris`: Green → Cyan → Blue → Violet → Magenta → Coral → Yellow.
- Bedeutung nie nur über Farbe; Kontrast WCAG AA anstreben.

## Typografie
- **Display:** `Big Shoulders` (eng, 800, kursiv) → `--font-display`.
- **Body:** `Schibsted Grotesk` → `--font-sans`.
- **Mono:** `JetBrains Mono` → `--font-mono` (Meta, Dauer, Datum, Slug).
- `.num` für große Zahlen; `.chroma` für chromatische Kante; `text-wrap`; `next/font` `swap`.

## Layout / Flächen
`max-w-6xl`, 4px-Skala, asymmetrischer Hero (Text + gestapelte Wrapped-Card),
Playlist-Zeilen für WIPs, `max-w-4xl` für Leseseiten. **320 px ohne horizontales Scrollen**.

## Bausteine
- `.card` — dunkle Fläche, 1px Linie, Inset-Highlight, tiefer Schatten.
- `.card-hover` — Lift + Periwinkle-Glow.
- `.iris-ring` — 1px Gradient-Ring via Mask.
- `.pill` — Mono-Label, 999px Radius.
- `.btn` + `.btn-primary` / `.btn-lime` / `.btn-ghost`.
- `.aurora` — geblurte Iridescence-Fläche.
- `.rings` — topografische Ringe, maskiert.
- `.site-bg` — fixe Aurora + Grain (SVG-Turbulence, 4,5 %).
- `.field` — Formular-Inputs; `.file-input` für `::file-selector-button`.

## Motion
Aurora-Drift (26 s), Float-Card (7 s), Marquee (34 s), Pulse-Dot (1,6 s).
Alle Animationen unter `prefers-reduced-motion` deaktiviert.

## Komponenten-Vokabular
Header (sticky, Glass, Nav-Pills, WIP-Dot), Footer (großes Wortmark), Skip-Link,
`PageHeading`, `BeatCard`, `YouTubeEmbed` (Click-to-play + nocookie), `WaveformPlayer`
(Canvas-Waveform, lazy via IntersectionObserver), `AudioPlayer`, `BeatFilter`,
`ShareButton`, `EmptyState`, `UploadForm`, TrackRows (`/ids/wip`).

## Player
- **Fertige Beats:** YouTube-Click-to-play-Fassade, `youtube-nocookie.com`, `rel=0`,
  selbst gehostete Thumbnails, Fallback-Link.
- **WIP:** serverseitiger Audio-Proxy, Waveform + Play/Pause + Dauer + Share,
  optional Download; `X-Robots-Tag: noindex`, `nosniff`.

## Zugänglichkeit (WCAG 2.2 AA)
Semantik, ein `h1`, Landmarks, sichtbare Fokus-Ringe (Lime), Tastatur, Skip-Link,
`<label>`/`aria`, Zielgrößen, Zoom/Reflow, `prefers-reduced-motion`, `lang="de"`,
Audio-Labels + Fallback, `aria-pressed` am Player.

## Verifiziert
`npm run lint` ✓, `npm run build` ✓ (Next 16.5, Turbopack, Cache Components, 33 Routen).
Screenshots Desktop 1440 / Mobile geprüft; keine Console-Errors, kein H-Overflow.
