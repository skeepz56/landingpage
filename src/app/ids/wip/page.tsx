import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { listWip, type WipMeta } from "@/lib/ids-storage";
import { siteConfig } from "@/config/site";
import { WaveformPlayer } from "@/components/waveform-player";
import { ShareButton } from "@/components/share-button";
import { EmptyState } from "@/components/empty-state";
import { UploadForm } from "@/components/upload-form";
import { PageHeading } from "@/components/page-heading";

export const metadata: Metadata = {
  title: "Work in Progress",
  robots: { index: false, follow: false },
};

export default function WipListPage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <PageHeading eyebrow="Wrapped-Style · öffentlich · nicht indexiert" title="WIP-Playlist.">
        <p>
          Hochgeladene WIPs, untereinander wie eine Playlist. <strong className="text-ink">Nicht
          indexiert</strong>, aber <strong className="text-ink">öffentlich hörbar/teilbar</strong> —
          jeder Track mit Waveform, Dauer und Share-Link.
        </p>
      </PageHeading>

      <Suspense fallback={<div className="card h-72 animate-pulse" aria-hidden="true" />}>
        <WipList />
      </Suspense>

      <section aria-labelledby="upload-heading" className="card mt-12 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="upload-heading" className="num text-2xl">Hochladen</h2>
            <p className="meta mt-1">Privater Store · Verfizierung · keine Datenbank</p>
          </div>
          <span className="pill">Nur Owner</span>
        </div>
        <div className="mt-5">
          <UploadForm />
        </div>
      </section>
    </main>
  );
}

async function WipList() {
  await connection(); // dynamisch; kein Prerender von Blob-Daten (Cache-Components)
  const tracks: WipMeta[] = await listWip();

  if (tracks.length === 0) {
    return <EmptyState title="Noch keine WIPs" description="Lade unten etwas hoch. Leer ist besser als erfunden." />;
  }

  return (
    <ul className="card divide-y divide-line overflow-hidden">
      {tracks.map((t, i) => {
        const audioSrc = `/ids/wip/${t.slug}/audio`;
        const shareUrl = `${siteConfig.url}/ids/wip/${t.slug}`;
        return (
          <li
            key={t.slug}
            className="group grid grid-cols-[2rem_1fr] items-center gap-3 px-4 py-4 transition-colors hover:bg-white/[0.03] sm:grid-cols-[2.5rem_1fr_auto]"
          >
            <span aria-hidden="true" className="num text-lg text-muted/60 transition-colors group-hover:text-accent">
              {String(i + 1).padStart(2, "0")}
            </span>

            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <Link
                  href={`/ids/wip/${t.slug}`}
                  className="truncate font-display text-lg font-bold text-ink transition-colors hover:text-accent"
                >
                  {t.title}
                </Link>
                <span className="meta">{t.format}</span>
              </div>
              <WaveformPlayer src={audioSrc} title={t.title} />
            </div>

            <div className="col-span-2 sm:col-span-1 sm:pl-2">
              <ShareButton url={shareUrl} title={t.title} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
