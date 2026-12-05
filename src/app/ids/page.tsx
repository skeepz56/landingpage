import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { listWip, toPublicTrack } from "@/lib/ids-storage";
import { PageHeading } from "@/components/page-heading";
import { EmptyState } from "@/components/empty-state";
import { WipPlayer } from "@/components/wip-player";

export const metadata: Metadata = {
  title: "Work in Progress",
  description: "Unfertige Tracks von skeepz zum Reinhören.",
  robots: { index: false, follow: false },
};

export default function IdsPage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <PageHeading title="Work in Progress">
        <p>Unfertige Beats, Skizzen und Demos. Nicht in Suchmaschinen, aber jeder mit Link kann hören.</p>
      </PageHeading>
      <Suspense fallback={<div className="player h-96 rounded-3xl" />}>
        <Playlist />
      </Suspense>
      <p className="mt-12 border-t border-line pt-4 text-sm text-muted">
        <Link href="/ids/upload" className="inline-flex min-h-11 items-center underline">
          Track hochladen
        </Link>{" "}
        (nur mit Passwort)
      </p>
    </main>
  );
}

async function Playlist() {
  await connection(); // bei jedem Aufruf frisch aus dem Speicher
  const tracks = await listWip().catch((error) => {
    console.error("WIP-Liste nicht ladbar", error);
    return null;
  });
  if (!tracks) {
    return <EmptyState title="Nicht erreichbar" description="Die Tracks konnten nicht geladen werden. Bitte die Seite neu laden." />;
  }
  if (!tracks.length) {
    return <EmptyState title="Noch keine Tracks" description="Sobald etwas hochgeladen ist, steht es hier." />;
  }
  return <WipPlayer tracks={tracks.map(toPublicTrack)} />;
}
