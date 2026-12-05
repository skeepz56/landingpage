import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { readWipMeta } from "@/lib/ids-storage";
import { ShareButton } from "@/components/share-button";
import { WaveformPlayer } from "@/components/waveform-player";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Work in Progress",
  robots: { index: false, follow: false }, // noindex, aber öffentlich hörbar/teilbar
};

const MIME_BY_FORMAT: Record<string, string> = {
  mp3: "audio/mpeg", wav: "audio/wav", aiff: "audio/aiff", flac: "audio/flac", ogg: "audio/ogg", m4a: "audio/mp4",
};

async function WipDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const meta = await readWipMeta(slug);
  if (!meta) notFound();

  const audioSrc = `/ids/wip/${meta.slug}/audio`;
  const shareUrl = `${siteConfig.url}/ids/wip/${meta.slug}`;
  const d = new Date(meta.uploadedAt);
  const date = Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("de-DE", { year: "numeric", month: "short", day: "numeric" });

  return (
    <article>
      <Link href="/ids/wip" className="meta transition-colors hover:text-accent">
        ← WIP-Playlist
      </Link>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <span className="pill">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-accent-2 pulse-dot" />
          WIP · öffentlich
        </span>
        <span className="pill">{meta.format.toUpperCase()}</span>
        {date ? <span className="pill">{date}</span> : null}
      </div>

      <h1 className="chroma mt-4 font-display text-[clamp(2.4rem,7vw,5rem)] font-extrabold italic leading-[0.84]">
        {meta.title}
      </h1>

      <div className="card iris-ring mt-6 p-5">
        <WaveformPlayer src={audioSrc} title={meta.title} />
        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line pt-5">
          <ShareButton url={shareUrl} title={meta.title} />
          {meta.download ? (
            <a
              href={`${audioSrc}?download=1`}
              download
              className="btn btn-ghost"
            >
              Herunterladen
            </a>
          ) : null}
          <span className="meta">
            {meta.sizeBytes ? `${Math.max(1, Math.round(meta.sizeBytes / 1024))} KB · ` : ""}
            nicht indexiert
          </span>
          {/* nativer Fallback */}
          <audio controls preload="metadata" className="sr-only" aria-label={`${meta.title} abspielen`}>
            <source src={audioSrc} type={meta.mimeType ?? MIME_BY_FORMAT[meta.format]} />
          </audio>
        </div>
      </div>

      {meta.notes ? <p className="mt-6 whitespace-pre-line text-muted">{meta.notes}</p> : null}

      <p className="meta mt-8 border-t border-line pt-4">
        Unfertig · WIP · <strong className="text-ink">nicht indexiert</strong>, aber öffentlich
        hörbar/teilbar über direkten Link. Keine Lizenz zur Veröffentlichung. Rechte bleiben bei
        skeepz.
      </p>
    </article>
  );
}

export default function WipPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
      <Suspense fallback={<div className="card h-72 animate-pulse" aria-hidden="true" />}>
        <WipDetail params={params} />
      </Suspense>
    </main>
  );
}
