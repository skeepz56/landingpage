import type { Metadata } from "next";
import { Suspense } from "react";
import {
  Big_Shoulders,
  JetBrains_Mono,
  Schibsted_Grotesk,
} from "next/font/google";
import "./globals.css";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { rootMetadata, siteConfig } from "@/config/site";

const display = Big_Shoulders({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "700", "800", "900"],
  display: "swap",
});

const body = Schibsted_Grotesk({
  variable: "--font-body",
  subsets: ["latin"],
  display: "swap",
});

const mono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = rootMetadata();

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang={siteConfig.lang}
      className={`${display.variable} ${body.variable} ${mono.variable}`}
    >
      <body className="flex min-h-dvh flex-col bg-bg text-ink antialiased">
        <div className="site-bg" aria-hidden="true" />
        <a href="#inhalt" className="skip-link">
          Zum Inhalt springen
        </a>
        <Suspense fallback={<header className="sticky top-0 z-50 h-16 border-b border-line bg-bg" />}><SiteHeader /></Suspense>
        <div id="inhalt" tabIndex={-1} className="flex-1">
          {children}
        </div>
        <SiteFooter />
      </body>
    </html>
  );
}
