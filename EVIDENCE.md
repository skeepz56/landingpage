# EVIDENCE.md

Jede externe Behauptung: Claim · Quelle · Konfidenz · erlaubte Formulierung · Ort.
**Nichts erfinden.** Unbestätigtes → `[NEEDS INPUT]`, nicht veröffentlichen.

| Claim | Quelle | Konfidenz | Erlaubte Formulierung | Ort |
|---|---|---|---|---|
| Beats liegen auf YouTube `@Skeepz` | Nutzer + RSS `youtube.com/feeds/videos.xml?channel_id=UCJ-w-ZOJ5sW75IwOrtw8LSw` | hoch | „Fertige Beats auf YouTube @Skeepz" | /, /beats, Footer |
| Kanal-Handle `@Skeepz` | Nutzer + Kanal-URL | hoch | Link `youtube.com/@Skeepz` | siteConfig, Footer |
| 15 Beats im Snapshot | geparstes RSS, `src/data/beats.ts` | mittel (RSS liefert max. ~15, keine Voll-Liste) | keine „X Beats"-Zahl öffentlich behaupten | intern |
| Beat-Titel + Datum + Video-ID + Thumbnail | YouTube-RSS `<title>/<published>/<yt:videoId>/<media:thumbnail>` | hoch | Titel unverändert; Datum formatiert | BeatCard, /beats/[slug] |
| „FREE" im Titel | `<title>` enthält FREE/|FREE|/[FREE] | hoch | „FREE im Titel – keine volle Lizenz-Zusage" | Badge „Free", /beats |
| Keine BPM/Key/Genre | nicht im Feed | sicher | nicht anzeigen; Felder optional leer | types.ts |
| Lizenzmodell | nicht bestätigt | offen `[NEEDS INPUT]` | „finale Lizenzbedingungen werden geklärt"; Kontakt | /kontakt, Footer, /beats/[slug] |
| Kontakt-E-Mail | nicht bestätigt | offen `[NEEDS INPUT]` | Platzhalter statt erfinden | siteConfig.contactEmail=null, /kontakt |
| Hosting Vercel + GitHub | Vercel-Projekt `skeepz/landingpage`, public repo | hoch | „gehostet auf Vercel" | Footer/Datenschutz |
| `youtube-nocookie.com` + Click-to-load + **selbst gehostete Thumbnails** (kein `i.ytimg.com` vor Klick) | Implementierung | hoch | korrekt beschreiben | YouTubeEmbed, /datenschutz |
| WIP unlisted + noindex | Implementierung robots + meta | hoch | „nicht öffentlich gelistet / nicht indexiert" | /ids, robots.ts |
| Rechte/Impressum | nicht bestätigt | offen `[NEEDS INPUT]` | Seite mit klarem Platzhalter | /impressum |
| Kein Formular / keine eigenen Cookies (aktuell) | Implementierung | hoch | so schreiben; YouTube-Embed separat | /datenschutz |

**Temporal/`[NEEDS INPUT]`:** eigene Domain, finale Rechtstexte, echte WIP-Dateien, Phase-2-Upload.
**Keine** Testimonials, Logos, Streaming-Zahlen, BPM/Key, Earnings, „#1" etc. ohne Beleg.
