import { texte } from "@/content/texte";
import type { Metadata } from "next";
import { BackLink } from "@/components/back-link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { readWipMeta, toPublicTrack } from "@/lib/ids-storage";
import { WipPlayer } from "@/components/wip-player";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  let meta;
  try {
    meta = await readWipMeta(slug);
  } catch {
    meta = undefined; // Speicherfehler: Seite trotzdem ausliefern
  }
  if (meta === null || meta?.openLink === false) notFound(); // echter 404-Status statt Soft-404
  const title = meta ? meta.title : texte.stash.titel;
  const description = texte.stash.metaEinzel;
  return {
    title,
    description,
    // Vorschau im Messenger zeigt den Tracknamen; Suchmaschinen bleiben draußen.
    openGraph: { title, description },
    robots: { index: false, follow: false },
  };
}

async function Detail({ params }: Props) {
  const { slug } = await params;
  const meta = await readWipMeta(slug);
  if (!meta || !meta.openLink) notFound();
  return (
    <>
      <h1 className="thermal break-words text-[clamp(2rem,9.5vw,5rem)] uppercase">{meta.title}</h1>
      <p className="mb-6 mt-3 text-lg text-muted">{texte.stash.von}</p>
      {/* Klebeband an der oberen Ecke des Players; der Text bleibt normaler Fließtext für Screenreader. */}
      <div className="relative pt-9 sm:pt-[1.15rem]">
        <p className="tape-note tape-corner">{texte.stash.einzelHinweis}</p>
        <WipPlayer key={meta.slug} tracks={[toPublicTrack(meta, true)]} solo />
      </div>
    </>
  );
}

export default function WipPage({ params }: Props) {
  return (
    <main data-zone="stash" className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <BackLink href="/stash">{texte.stash.zurueck}</BackLink>
      <Suspense fallback={<div className="skeleton h-96" />}>
        <Detail params={params} />
      </Suspense>
    </main>
  );
}
