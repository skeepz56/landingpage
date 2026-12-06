import type { Metadata } from "next";
import Link from "next/link";
import { texte } from "@/content/texte";

const t = texte.nichtGefunden;

export const metadata: Metadata = { title: t.titel };

export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <p className="thermal font-display text-[clamp(6rem,34vw,15rem)] leading-none">{t.code}</p>
      <h1 className="mt-4 text-[clamp(2rem,7vw,3.5rem)]">{t.titel}</h1>
      <p className="mt-4 text-lg text-muted">{t.text}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/" className="btn btn-lime">
          {t.start}
        </Link>
        <Link href="/beats" className="btn btn-ghost">
          {t.beats}
        </Link>
      </div>
    </main>
  );
}
