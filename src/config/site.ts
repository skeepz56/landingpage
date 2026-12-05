import type { Metadata } from "next";

/**
 * Zentrale Website-Konfiguration.
 * Alles, was hier als [NEEDS INPUT] markiert ist, muss von dir ergänzt werden.
 */
export const siteConfig = {
  /** Anzeigename auf der Seite */
  name: "skeepz",
  /** Arbeitstitel des Projekts */
  title: "Beatspage",
  /** kurze Beschreibung für Meta + Footer */
  description:
    "skeepz – persönliches Beat-Portfolio. Fertige Beats liegen auf YouTube; unfertige Work-in-Progress-Tracks sind öffentlich hörbar, aber nicht indexiert.",
  /** kanonische URL; Platzhalter bis eigene Domain verbunden ist */
  url: "https://landingpage-skeepz.vercel.app",
  /** Sprache */
  lang: "de",
  /** Kontakt – noch offen [NEEDS INPUT] */
  contactEmail: null as string | null,
  /** Kanal-ID für den automatischen Beat-Import */
  youtubeChannelId: "UCJ-w-ZOJ5sW75IwOrtw8LSw",
  /** Impressum: leer = Hinweis "wird ergänzt" */
  legal: { name: "", address: "", email: "" },
  /** YouTube-Kanal */
  youtubeChannelUrl: "https://www.youtube.com/@Skeepz",
  /** weitere Socials [NEEDS INPUT] – leer lassen statt erfinden */
  socials: [] as { label: string; href: string }[],
  /** Navigation */
  nav: [
    { label: "Start", href: "/" },
    { label: "Beats", href: "/beats" },
    { label: "WIP", href: "/ids" },
    { label: "Kontakt", href: "/kontakt" },
  ],
} as const;

export const NEEDS_INPUT = "[NEEDS INPUT]";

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
