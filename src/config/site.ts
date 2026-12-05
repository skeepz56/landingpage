import type { Metadata } from "next";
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
  url: "https://landingpage-skeepz.vercel.app",
  /** Sprache */
  lang: "de",
  /** Kanal-ID für den automatischen Beat-Import */
  youtubeChannelId: "UCJ-w-ZOJ5sW75IwOrtw8LSw",
  /** YouTube-Kanal */
  youtubeChannelUrl: "https://www.youtube.com/@Skeepz",
  /** Navigation */
  nav: [
    { label: texte.menue.start, href: "/" },
    { label: texte.menue.beats, href: "/beats" },
    { label: texte.menue.wip, href: "/ids" },
  ],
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
