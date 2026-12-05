import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { listWip, type WipMeta } from "@/lib/ids-storage";
import { siteConfig } from "@/config/site";
import { WaveformPlayer } from "@/components/waveform-player";
import { ShareButton } from "@/components/share-button";
import { PageHeading } from "@/components/page-heading";
import { unfinishedTracks } from "@/data/ids";

export const metadata = {
  title: "Work in Progress",
  description: "Unfertige Tracks – nicht indexiert, öffentlich teilbar.",
  robots: { index: false, follow: false },
};

function formatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("de-DE", { year: "numeric", month: "short", day: "numeric" });
}

export default function IdsPage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <PageHeading eyebrow="Öffentlich · nicht indexiert" title="Work in Progress.">
        <p>
          Unfertige Beats, Skizzen und Demos. <strong className="text-ink">Öffentlich hörbar und
          teilbar</strong>, aber <strong className="text-ink">nicht indexiert</strong>. Nur skeepz
          fügt Tracks hinzu.
        </p>
        <p className="meta">
          Formate: MP3 · WAV · AIFF · FLAC · OGG · M4A (Browser-Support variiert; MP3 überall
          abspielbar).
        </p>
      </PageHeading>

      <Suspense fallback={<div className="card h-56 animate-pulse" aria-hidden="true" />}>
        <LatestWip />
      </Suspense>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Link href="/ids/wip" className="card card-hover group p-6">
          <span className="pill">Playlist</span>
          <h2 className="num mt-3 text-3xl">Alle WIPs</h2>
          <p className="mt-2 text-sm text-muted">
            Waveform, Dauer und Share-Link — untereinander wie eine Playlist.
          </p>
          <span className="meta mt-4 inline-block text-accent group-hover:underline">Öffnen →</span>
        </Link>

        <Link href="/ids/upload" className="card card-hover group p-6">
          <span className="pill">Owner</span>
          <h2 className="num mt-3 text-3xl">WIP hochladen</h2>
          <p className="mt-2 text-sm text-muted">
            Nur mit Verfizierung. Privater Store, keine Datenbank.
          </p>
          <span className="meta mt-4 inline-block text-accent group-hover:underline">Hochladen →</span>
        </Link>
      </div>

      {unfinishedTracks.length > 0 ? (
        <ul className="mt-6 space-y-3">
          {unfinishedTracks.map((t) => (
            <li key={t.id}>
              <Link
                href={`/ids/${t.slug}`}
                className="card card-hover flex items-center justify-between gap-4 p-4"
              >
                <span className="min-w-0">
                  <span className="block truncate font-display text-lg font-bold text-ink">{t.title}</span>
                  <span className="meta">
                    {t.format.toUpperCase()}
                    {t.version ? ` · ${t.version}` : ""}
                    {formatDate(t.uploadedAt) ? ` · ${formatDate(t.uploadedAt)}` : ""}
                  </span>
                </span>
                <span aria-hidden="true" className="shrink-0 rounded-full border border-line px-2.5 py-1 text-xs text-muted">→</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}

      <p className="meta mt-10 border-t border-line pt-4">
        Hochgeladene WIPs sind öffentlich hörbar/teilbar, aber nicht indexiert und nicht öffentlich
        gelistet. Owner-Upload ist Token-geschützt. {siteConfig.url}/ids/wip
      </p>
    </main>
  );
}

async function LatestWip() {
  await connection();
  const tracks: WipMeta[] = await listWip();
  const latest = tracks[0];

  return (
    <section aria-labelledby="latest-wip-heading" className="card iris-ring relative overflow-hidden p-5 sm:p-6">
      <div aria-hidden="true" className="absolute -right-16 -top-16 size-56 rounded-full bg-accent/20 blur-3xl" />
      <div className="relative">
        <div className="flex items-center justify-between gap-3">
          <span className="pill">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-accent-2 pulse-dot" />
            Neuestes WIP
          </span>
          {latest ? <span className="meta">{latest.format}</span> : null}
        </div>

        <h2 id="latest-wip-heading" className="num mt-4 text-3xl sm:text-4xl">
          {latest ? latest.title : "Noch nichts hochgeladen."}
        </h2>

        {!latest ? (
          <>
            <p className="mt-2 max-w-sm text-sm text-muted">
              Sobald der erste Track drin ist, erscheint er hier — mit Waveform, Dauer und
              Share-Link.
            </p>
            <Link href="/ids/upload" className="btn btn-ghost mt-5">
              Ersten WIP hochladen
            </Link>
          </>
        ) : (
          <>
            <div className="mt-5 rounded-xl border border-line bg-bg/50 p-4">
              <WaveformPlayer src={`/ids/wip/${latest.slug}/audio`} title={latest.title} />
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link href="/ids/wip" className="btn btn-primary">
                Zur WIP-Liste →
              </Link>
              <ShareButton
                url={`${siteConfig.url}/ids/wip/${latest.slug}`}
                title={latest.title}
              />
            </div>
            <p className="meta mt-3">
              {tracks.length} WIP{tracks.length === 1 ? "" : "s"} · öffentlich hörbar · nicht indexiert
            </p>
          </>
        )}
      </div>
    </section>
  );
}
