"use client";

import "./globals.css";
import { texte } from "@/content/texte";
import { siteConfig } from "@/config/site";

const t = texte.fehler;

/** Ersetzt das Root-Layout, wenn dieses selbst fehlschlägt: eigenes html/body, keine Schriften oder Kopfzeile. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang={siteConfig.lang}>
      <body className="min-h-dvh antialiased">
        <main className="mx-auto w-full max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
          <h1 className="thermal break-words text-[clamp(2.4rem,9vw,5rem)]">{t.titel}</h1>
          <div className="panel mt-6 max-w-prose p-5">
            <p className="text-lg text-muted">{t.text}</p>
            <div className="mt-5">
              <button type="button" onClick={reset} className="btn btn-lime">
                {t.neuLaden}
              </button>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
