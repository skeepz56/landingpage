import { texte } from "@/content/texte";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { listPublicWip, toPublicTrack } from "@/lib/ids-storage";
import { PageHeading } from "@/components/page-heading";
import { EmptyState } from "@/components/empty-state";
import { ReloadButton } from "@/components/reload-button";
import { StashFilter } from "@/components/stash-filter";

export const metadata: Metadata = {
  title: texte.stash.titel,
  description: texte.stash.metaBeschreibung,
  robots: { index: false, follow: false },
};

export default function StashPage() {
  return (
    <main data-zone="stash" className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <PageHeading title={texte.stash.titel}>
        <p>{texte.stash.intro}</p>
      </PageHeading>
      <Suspense fallback={<div className="skeleton h-96" />}>
        <Playlist />
      </Suspense>
      <p className="mt-12 border-t border-line pt-4 text-sm text-muted">
        <Link href="/stash/upload" className="inline-flex min-h-11 items-center underline">
          {texte.stash.hochladen}
        </Link>{" "}
        {texte.stash.hochladenHinweis}
      </p>
    </main>
  );
}

async function Playlist() {
  await connection(); // bei jedem Aufruf frisch aus dem Speicher
  const tracks = await listPublicWip().catch((error) => {
    console.error("Stash-Liste nicht ladbar", error);
    return null;
  });
  if (!tracks) {
    return (
      <EmptyState title={texte.stash.fehlerTitel} description={texte.stash.fehlerText}>
        <ReloadButton>{texte.stash.neuLaden}</ReloadButton>
      </EmptyState>
    );
  }
  if (!tracks.length) {
    return <EmptyState cold title={texte.stash.leerTitel} description={texte.stash.leerText} />;
  }
  return <StashFilter tracks={tracks.map((m) => toPublicTrack(m))} />;
}
