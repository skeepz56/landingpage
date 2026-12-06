"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { texte } from "@/content/texte";
import { playSummary, storageBytes } from "@/lib/dashboard";
import { SESSION, errorKind, ownerFetch } from "@/lib/owner-api";
import { formatBytes } from "@/lib/wip-format";
import type { OwnerStats, OwnerTrack } from "@/lib/types";

const t = texte.dashboard;
const tv = texte.verwaltung;

interface Extra {
  shares: Partial<Record<"aktiv" | "abgelaufen" | "widerrufen", number>>;
  tapes: Partial<Record<"aktiv" | "abgelaufen", number>>;
  beats: { source: "api" | "rss"; cacheSavedAt: string | null };
}

const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("de-DE", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" });

function Tile({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="panel p-4">
      <h3 className="text-base text-muted">{title}</h3>
      {children}
    </section>
  );
}

const Big = ({ children }: { children: React.ReactNode }) => <p className="mt-1 font-display text-3xl tabular-nums">{children}</p>;

type Cleanup =
  | { phase: "idle" }
  | { phase: "busy" }
  | { phase: "preview"; count: number; bytes: number }
  | { phase: "confirm"; count: number; bytes: number }
  | { phase: "done"; deleted: number; bytes: number }
  | { phase: "error"; message: string };

/** Startbereich der Verwaltung: Plays, Links, Tapes, Speicher, Beat-Import, Aufräumen. */
export function OwnerDashboard({
  tracks,
  stats,
  requirePassword,
}: {
  tracks: OwnerTrack[];
  stats: OwnerStats | null;
  requirePassword: () => string | null;
}) {
  const [extra, setExtra] = useState<Extra | null>(null);
  const [cleanup, setCleanup] = useState<Cleanup>({ phase: "idle" });
  const tokens = tracks.flatMap((x) => x.shares);
  // Nur bei geänderter Link-Menge neu laden.
  const tokenKey = tokens.join(",");

  useEffect(() => {
    let cancelled = false;
    ownerFetch("/api/ids/dashboard", SESSION, "POST", { tokens: tokenKey ? tokenKey.split(",") : [] })
      .then(async (res) => {
        if (!cancelled) setExtra((await res.json()) as Extra);
      })
      .catch(() => !cancelled && setExtra(null));
    return () => {
      cancelled = true;
    };
  }, [tokenKey]);

  const { total, top } = playSummary(tracks, stats?.connected ? stats.tracks : {});

  async function runCleanup(confirm: boolean) {
    const secret = requirePassword();
    if (!secret) return;
    setCleanup({ phase: "busy" });
    try {
      const res = await ownerFetch("/api/ids/cleanup", secret, "POST", confirm ? { confirm: true } : {});
      const body = (await res.json()) as { count?: number; bytes: number; deleted?: number };
      setCleanup(confirm ? { phase: "done", deleted: body.deleted ?? 0, bytes: body.bytes } : { phase: "preview", count: body.count ?? 0, bytes: body.bytes });
    } catch (err) {
      const kind = errorKind(err);
      setCleanup({ phase: "error", message: kind === "passwort" ? tv.fehler.passwort : kind === "netz" ? tv.fehler.netz : t.aufraeumenFehler });
    }
  }

  return (
    <section aria-labelledby="dashboard-heading" className="space-y-4">
      <h2 id="dashboard-heading" className="text-2xl">{t.titel}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <Tile title={t.plays}>
          {stats?.connected ? (
            <>
              <Big>{total}</Big>
              {top.length ? (
                <ol aria-label={t.top} className="mt-2 space-y-1 text-sm">
                  {top.map((row) => (
                    <li key={row.slug} className="flex justify-between gap-3">
                      <span className="min-w-0 break-words">{row.title}</span>
                      <span className="font-mono tabular-nums text-muted">{row.plays}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-2 text-sm text-muted">{tv.nochNichtGehoert}</p>
              )}
            </>
          ) : (
            <p className="mt-2 text-sm text-muted">{tv.zaehlerAus}</p>
          )}
        </Tile>

        <Tile title={t.links}>
          {extra ? (
            <p className="mt-2 text-sm">
              <span className="text-accent-2">{extra.shares.aktiv ?? 0} {tv.status.aktiv}</span>
              <span className="text-muted"> · {extra.shares.abgelaufen ?? 0} {tv.status.abgelaufen} · {extra.shares.widerrufen ?? 0} {tv.status.widerrufen}</span>
            </p>
          ) : (
            <p className="mt-2 text-sm text-muted">{tv.laedt}</p>
          )}
        </Tile>

        <Tile title={t.tapes}>
          {extra ? (
            <p className="mt-2 text-sm">
              <span className="text-accent-2">{extra.tapes.aktiv ?? 0} {tv.status.aktiv}</span>
              <span className="text-muted"> · {extra.tapes.abgelaufen ?? 0} {tv.status.abgelaufen}</span>
            </p>
          ) : (
            <p className="mt-2 text-sm text-muted">{tv.laedt}</p>
          )}
        </Tile>

        <Tile title={t.speicher}>
          <Big>{formatBytes(storageBytes(tracks))}</Big>
          <p className="mt-1 text-sm text-muted">{t.speicherHinweis}</p>
        </Tile>

        <Tile title={t.beatImport}>
          {extra ? (
            <p className="mt-2 text-sm">
              <span className="font-semibold">{extra.beats.source === "api" ? t.quelleApi : t.quelleRss}</span>
              {extra.beats.cacheSavedAt ? <span className="text-muted"> · {t.cacheStand} {formatDateTime(extra.beats.cacheSavedAt)}</span> : null}
            </p>
          ) : (
            <p className="mt-2 text-sm text-muted">{tv.laedt}</p>
          )}
        </Tile>

        <Tile title={t.schnellzugriff}>
          <ul className="mt-1">
            <li><a href="#now-heading" className="inline-flex min-h-11 items-center text-accent-3 underline">{tv.jetztTitel}</a></li>
            <li><a href="#upcoming-heading" className="inline-flex min-h-11 items-center text-accent-3 underline">{texte.demnaechst.titel}</a></li>
            <li><Link href="/stash/upload/beats" className="inline-flex min-h-11 items-center text-accent-3 underline">{texte.beatMeta.link}</Link></li>
          </ul>
        </Tile>
      </div>

      <div className="panel p-4">
        <h3 className="text-base text-muted">{t.verwaist}</h3>
        <p className="mt-1 text-sm text-muted">{t.verwaistHinweis}</p>
        {cleanup.phase === "idle" || cleanup.phase === "error" || cleanup.phase === "done" ? (
          <button type="button" className="btn btn-sm btn-ghost mt-3" onClick={() => runCleanup(false)}>{t.suchen}</button>
        ) : null}
        {cleanup.phase === "busy" ? <p role="status" className="mt-3 text-sm font-semibold text-muted">{t.sucht}</p> : null}
        {cleanup.phase === "preview" || cleanup.phase === "confirm" ? (
          <div role="status" className="mt-3">
            <p className="font-semibold">
              {cleanup.count ? `${cleanup.count} ${t.dateien}, ${formatBytes(cleanup.bytes)}` : t.keine}
            </p>
            {cleanup.count && cleanup.phase === "preview" ? (
              <button type="button" className="btn btn-sm btn-ghost mt-3" onClick={() => setCleanup({ ...cleanup, phase: "confirm" })}>{t.loeschen}</button>
            ) : null}
          </div>
        ) : null}
        {cleanup.phase === "confirm" ? (
          <div role="group" aria-label={t.loeschenFrage} className="mt-3 rounded-lg border border-danger p-3">
            <p className="font-semibold">{t.loeschenFrage}</p>
            <p className="mt-1 text-sm text-muted">{t.loeschenFolge}</p>
            <div className="mt-3 flex flex-wrap gap-3">
              <button type="button" autoFocus className="btn btn-sm btn-ghost" onClick={() => setCleanup({ phase: "idle" })}>{tv.abbrechen}</button>
              <button type="button" className="btn btn-sm bg-danger text-accent-ink" onClick={() => runCleanup(true)}>{t.loeschenJa}</button>
            </div>
          </div>
        ) : null}
        {cleanup.phase === "done" ? <p role="status" className="mt-3 font-semibold">{cleanup.deleted} {t.dateien} {t.geloescht} ({formatBytes(cleanup.bytes)})</p> : null}
        {cleanup.phase === "error" ? <p role="alert" className="mt-3 text-danger">{cleanup.message}</p> : null}
      </div>
    </section>
  );
}
