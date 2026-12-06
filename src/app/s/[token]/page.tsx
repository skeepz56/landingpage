import { texte } from "@/content/texte";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { readWipMeta, toPublicTrack } from "@/lib/ids-storage";
import { validShareFor } from "@/lib/shares";
import { WipPlayer } from "@/components/wip-player";

type Props = { params: Promise<{ token: string }> };

/** Link und Track laden; null bei unbekanntem, widerrufenem oder abgelaufenem Link. */
async function load(token: string) {
  await connection(); // Ablauf hängt von der Uhrzeit: nie zwischenspeichern
  const share = await validShareFor(token);
  if (!share) return null;
  const meta = await readWipMeta(share.slug);
  return meta ? { share, meta } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params;
  const found = await load(token).catch(() => undefined);
  if (found === null) notFound(); // echter 404-Status
  const title = found ? found.meta.title : texte.stash.titel;
  const description = texte.link.meta;
  return {
    title,
    description,
    openGraph: { title, description },
    robots: { index: false, follow: false },
  };
}

async function Detail({ params }: Props) {
  const { token } = await params;
  const found = await load(token);
  if (!found) notFound();
  const { share, meta } = found;
  // Download und Audio laufen über den Token des Links; seine Freigabe ersetzt die des Tracks.
  const pub = toPublicTrack(meta, true);
  // Anhänge nur zeigen, wenn dieser Link sie laden darf (offener Link an oder Download-Freigabe des Links).
  const track = { ...pub, download: share.download, shareToken: token, files: meta.openLink || share.download ? pub.files : undefined };
  return (
    <>
      <h1 className="thermal break-words text-[clamp(2rem,9.5vw,5rem)] uppercase">{meta.title}</h1>
      <p className="mb-6 mt-3 text-lg text-muted">{texte.stash.von}</p>
      <div className="relative pt-9 sm:pt-[1.15rem]">
        <p className="tape-note tape-corner">{texte.link.hinweis}</p>
        <WipPlayer key={token} tracks={[track]} solo />
      </div>
    </>
  );
}

export default function SharePage({ params }: Props) {
  return (
    <main data-zone="stash" className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <Suspense fallback={<div className="skeleton h-96" />}>
        <Detail params={params} />
      </Suspense>
    </main>
  );
}
