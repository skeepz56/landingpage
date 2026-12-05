import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { readWipMeta, toPublicTrack } from "@/lib/ids-storage";
import { WipPlayer } from "@/components/wip-player";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const meta = await readWipMeta(slug).catch(() => null);
  const title = meta ? `${meta.title} (WIP)` : "Work in Progress";
  const description = "Unfertiger Track von skeepz zum Reinhören.";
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
      <h1 className="sr-only">{meta.title}, Work in Progress</h1>
      <WipPlayer key={meta.slug} tracks={[toPublicTrack(meta)]} />
      <p className="mt-6 max-w-prose text-sm text-muted">
        Unfertiger Stand. Bitte nicht weiterveröffentlichen, die Rechte bleiben bei skeepz.
      </p>
    </>
  );
}

export default function WipPage({ params }: Props) {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <Link href="/ids" className="mb-6 inline-flex min-h-11 items-center text-muted underline hover:text-ink">
        Alle WIP-Tracks
      </Link>
      <Suspense fallback={<div className="player h-96 rounded-3xl" />}>
        <Detail params={params} />
      </Suspense>
    </main>
  );
}
