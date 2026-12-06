import type { Metadata } from "next";
import Link from "next/link";
import { texte } from "@/content/texte";
import { HeroTitle } from "@/components/hero-title";

const t = texte.nichtGefunden;

export const metadata: Metadata = { title: t.titel };

export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <HeroTitle lines={[t.code]} />
      <h2 className="mt-4 text-[clamp(2rem,7vw,3.5rem)]">{t.titel}</h2>
      <p className="mt-4 text-lg text-muted">{t.text}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/" className="btn btn-lime">
          {t.start}
        </Link>
        <Link href="/beats" className="btn btn-ghost">
          {t.beats}
        </Link>
        <Link href="/stash" className="btn btn-ghost">
          {t.stash}
        </Link>
      </div>
    </main>
  );
}
