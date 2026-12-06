"use client";

import Link from "next/link";
import { texte } from "@/content/texte";

const t = texte.fehler;

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="thermal break-words text-[clamp(2.4rem,9vw,5rem)]">{t.titel}</h1>
      <div className="panel mt-6 max-w-prose p-5">
        <p className="text-lg text-muted">{t.text}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" onClick={reset} className="btn btn-lime">
            {t.neuLaden}
          </button>
          <Link href="/" className="btn btn-ghost">
            {t.start}
          </Link>
        </div>
      </div>
    </main>
  );
}
