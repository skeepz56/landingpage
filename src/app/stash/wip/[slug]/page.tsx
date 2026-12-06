import { texte } from "@/content/texte";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { readWipMeta, toPublicTrack } from "@/lib/ids-storage";
import { trackId } from "@/lib/wip-format";
import { WipPlayer } from "@/components/wip-player";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const meta = await readWipMeta(slug).catch(() => null);
  const title = meta ? `${texte.stash.id} ${trackId(meta.slug)}` : texte.stash.titel;
  const description = texte.stash.metaEinzel;
  return {
    title,
    description,
    // Vorschau im Messenger zeigt den Tracknamen; Suchmaschinen bleiben draußen.
    openGraph: { title, description, images: ["/opengraph-image"] },
    robots: { index: false, follow: false },
  };
}

async function Detail({ params }: Props) {
  const { slug } = await params;
  const meta = await readWipMeta(slug);
  if (!meta) notFound();
  return (
    <>
      <h1 className="thermal break-words font-mono text-[clamp(2rem,9.5vw,5rem)] uppercase">
        {texte.stash.id} {trackId(meta.slug)}
      </h1>
      <p className="mb-6 mt-3 break-words text-lg text-muted">
        {meta.title}
        <span className="block text-base">{texte.stash.von}</span>
      </p>
      <WipPlayer key={meta.slug} tracks={[toPublicTrack(meta)]} solo />
      <p className="mt-6 max-w-prose text-sm text-muted">
        {texte.stash.einzelHinweis}
      </p>
    </>
  );
}

export default function WipPage({ params }: Props) {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <Link href="/stash" className="mb-6 inline-flex min-h-11 items-center text-muted underline hover:text-ink">
        {texte.stash.zurueck}
      </Link>
      <Suspense fallback={<div className="player h-96 rounded-3xl" />}>
        <Detail params={params} />
      </Suspense>
    </main>
  );
}
