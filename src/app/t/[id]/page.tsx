import { texte } from "@/content/texte";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { readWipMeta, toPublicTrack } from "@/lib/ids-storage";
import { validTapeFor } from "@/lib/tapes";
import { WipPlayer } from "@/components/wip-player";

type Props = { params: Promise<{ id: string }> };

/** Tape und seine Tracks laden; null bei unbekanntem oder abgelaufenem Tape. */
async function load(id: string) {
  await connection(); // Ablauf hängt von der Uhrzeit: nie zwischenspeichern
  const tape = await validTapeFor(id);
  if (!tape) return null;
  const metas = await Promise.all(tape.slugs.map((slug) => readWipMeta(slug).catch(() => null)));
  return { tape, metas: metas.filter((m) => m !== null) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const found = await load(id).catch(() => undefined);
  if (found === null) notFound();
  const title = found ? found.tape.title : texte.stash.titel;
  const description = texte.tape.meta;
  return {
    title,
    description,
    openGraph: { title, description },
    robots: { index: false, follow: false },
  };
}

async function Detail({ params }: Props) {
  const { id } = await params;
  const found = await load(id);
  if (!found) notFound();
  const { tape, metas } = found;
  // Audio läuft über den Tape (?t=); Download gibt es hier nie.
  const tracks = metas.map((meta) => ({ ...toPublicTrack(meta), download: false, tapeId: id }));
  return (
    <>
      <h1 className="thermal break-words text-[clamp(2rem,9.5vw,5rem)] uppercase">{tape.title}</h1>
      {tape.greeting ? <p className="mb-6 mt-3 max-w-prose whitespace-pre-line break-words text-lg text-muted">{tape.greeting}</p> : <p className="mb-6 mt-3 text-lg text-muted">{texte.stash.von}</p>}
      {tracks.length ? (
        <div className="relative pt-9 sm:pt-[1.15rem]">
          <p className="tape-note tape-corner">{texte.tape.hinweis}</p>
          <WipPlayer key={id} tracks={tracks} />
        </div>
      ) : (
        <p className="text-muted">{texte.tape.leer}</p>
      )}
    </>
  );
}

export default function TapePage({ params }: Props) {
  return (
    <main data-zone="stash" className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <Suspense fallback={<div className="skeleton h-96" />}>
        <Detail params={params} />
      </Suspense>
    </main>
  );
}
