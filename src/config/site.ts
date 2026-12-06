import type { Metadata } from "next";
import { hasAboutContent } from "@/content/about";
import { texte } from "@/content/texte";

/**
 * Zentrale Website-Konfiguration.
 * Sichtbare Texte stehen in src/content/texte.ts.
 */
export const siteConfig = {
  /** Anzeigename auf der Seite */
  name: "skeepz",
  /** Arbeitstitel des Projekts */
  title: "Beatspage",
  /** kurze Beschreibung für Meta (Text: src/content/texte.ts) */
  description: texte.beschreibung,
  /** kanonische URL; Platzhalter bis eigene Domain verbunden ist */
  url: "https://skpz.de",
  /** Sprache */
  lang: "de",
  /** Kanal-ID für den automatischen Beat-Import */
  youtubeChannelId: "UCJ-w-ZOJ5sW75IwOrtw8LSw",
  /** YouTube-Kanal */
  youtubeChannelUrl: "https://www.youtube.com/@Skeepz",
  /** Navigation; „About“ erst, wenn in src/content/about.ts etwas steht */
  nav: [
    { label: texte.menue.start, href: "/" },
    { label: texte.menue.beats, href: "/beats" },
    { label: texte.menue.story, href: "/story" },
    ...(hasAboutContent() ? [{ label: texte.menue.about, href: "/about" }] : []),
    { label: texte.menue.stash, href: "/stash" },
  ] as { label: string; href: string }[],
} as const;

/** Basis-Metadaten; pro Seite überschreibbar. */
export function rootMetadata(): Metadata {
  return {
    metadataBase: new URL(siteConfig.url),
    title: {
      default: `${siteConfig.name} · Beats`,
      template: `%s · ${siteConfig.name}`,
    },
    description: siteConfig.description,
    applicationName: siteConfig.title,
    authors: [{ name: siteConfig.name }],
    creator: siteConfig.name,
    openGraph: {
      type: "website",
      locale: "de_DE",
      siteName: siteConfig.name,
      title: `${siteConfig.name} · Beats`,
      description: siteConfig.description,
      url: siteConfig.url,
    },
    twitter: { card: "summary_large_image" },
    robots: { index: true, follow: true },
  };
}
