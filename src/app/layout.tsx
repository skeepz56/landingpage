import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Dela_Gothic_One, JetBrains_Mono, Schibsted_Grotesk } from "next/font/google";
import "./globals.css";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { LightField } from "@/components/light-field";
import { PlayerProvider } from "@/components/player-provider";
import { MiniPlayer } from "@/components/mini-player";
import { RadioBar } from "@/components/radio";
import { TabTitle } from "@/components/tab-title";
import { ShortcutsDialog } from "@/components/shortcuts-dialog";
import { SiteAnalytics } from "@/components/analytics";
import { rootMetadata, siteConfig } from "@/config/site";
import { texte } from "@/content/texte";

// Eigene Variablennamen, damit sie nicht mit den Tailwind-Theme-Tokens kollidieren.
const display = Dela_Gothic_One({ variable: "--font-big", subsets: ["latin"], weight: "400", display: "swap" });
const body = Schibsted_Grotesk({ variable: "--font-body", subsets: ["latin"], display: "swap" });
const mono = JetBrains_Mono({ variable: "--font-code", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = rootMetadata();
export const viewport: Viewport = { themeColor: "#0e0c10" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang={siteConfig.lang} className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <head>
        {/* Bestätigung für Bing Webmaster Tools, muss dauerhaft stehen bleiben. */}
        <meta name="msvalidate.01" content="5702A0FAC98DEF74CE1407D7EA142728" />
        <link rel="alternate" type="application/rss+xml" title={texte.fusszeile.rssTitel} href="/feed.xml" />
      </head>
      <body className="flex min-h-dvh flex-col antialiased">
        <a href="#inhalt" className="skip-link">
          Zum Inhalt springen
        </a>
        <LightField />
        <Suspense fallback={<div className="h-16" />}>
          <SiteHeader />
        </Suspense>
        <PlayerProvider>
          <div id="inhalt" tabIndex={-1} className="flex-1">
            {children}
          </div>
          <SiteFooter />
          <MiniPlayer />
          <RadioBar />
          <TabTitle />
          <ShortcutsDialog />
        </PlayerProvider>
        <SiteAnalytics />
      </body>
    </html>
  );
}
