"use client";

import { useRef, useState, type FormEvent } from "react";
import { CopyLinkButton } from "@/components/share-button";
import { texte } from "@/content/texte";
import { errorKind, ownerFetch } from "@/lib/owner-api";
import { LABEL_MAX } from "@/lib/wip-format";
import type { Stat } from "@/lib/stats-marks";
import type { OwnerStats, OwnerTrack } from "@/lib/types";

const t = texte.verwaltung;

type ShareStatus = keyof typeof t.status;
interface OwnerShare {
  token: string;
  label: string;
  createdAt: string;
  expiresAt: string | null;
  download: boolean;
  status: ShareStatus;
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("de-DE", { day: "2-digit", month: "short", year: "numeric", timeZone: "Europe/Berlin" });

/** "x Plays · y % bis zum Ende · zuletzt …" oder ein Hinweis, wenn der Zähler fehlt. */
export function StatLine({ stats, stat }: { stats: OwnerStats | null; stat?: Stat }) {
  if (!stats?.connected) return <>{t.zaehlerAus}</>;
  if (!stat || !stat.plays) return <>{t.nochNichtGehoert}</>;
  const finished = Math.min(100, Math.round((stat.p100 / stat.plays) * 100));
  return (
    <>
      {stat.plays} {t.plays} · {finished} % {t.bisEnde}
      {stat.last ? ` · ${t.zuletzt} ${formatDate(stat.last)}` : ""}
    </>
  );
}

/** Persönliche Links eines Tracks; lädt die Liste erst beim Aufklappen. */
export function TrackLinks({
  track,
  stats,
  requirePassword,
  announce,
}: {
  track: OwnerTrack;
  stats: OwnerStats | null;
  requirePassword: () => string | null;
  announce: (text: string) => void;
}) {
  const [shares, setShares] = useState<OwnerShare[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const loaded = useRef(false);
  const base = `/api/ids/tracks/${track.slug}/shares`;

  function fail(err: unknown, fallback = t.fehler.speicher) {
    const kind = errorKind(err);
    setError(kind === "passwort" ? t.fehler.passwort : kind === "netz" ? t.fehler.netz : kind === "angaben" ? t.fehler.linkAngaben : fallback);
  }

  async function load() {
    const secret = requirePassword();
    if (!secret) return;
    setError(null);
    try {
      const res = await ownerFetch(base, secret);
      setShares(((await res.json()) as { shares: OwnerShare[] }).shares);
      loaded.current = true;
    } catch (err) {
      fail(err);
    }
  }

  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const secret = requirePassword();
    if (!secret) return;
    const data = new FormData(form);
    const date = String(data.get("expiresAt"));
    setBusy(true);
    setError(null);
    try {
      const res = await ownerFetch(base, secret, "POST", {
        label: String(data.get("label")).trim(),
        // Bis Ende des gewählten Tages (Ortszeit des Browsers).
        expiresAt: date ? new Date(`${date}T23:59:59`).toISOString() : null,
        download: data.get("download") === "on",
      });
      const { share } = (await res.json()) as { share: OwnerShare };
      setShares((all) => [share, ...(all ?? [])]);
      announce(`${t.linkAngelegt}: ${share.label}`);
      form.reset();
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  async function revoke(share: OwnerShare, revoked: boolean) {
    const secret = requirePassword();
    if (!secret) return;
    setBusy(true);
    setError(null);
    try {
      const res = await ownerFetch(`/api/ids/shares/${share.token}`, secret, "PATCH", { revoked });
      const { share: next } = (await res.json()) as { share: OwnerShare };
      setShares((all) => all?.map((s) => (s.token === next.token ? next : s)) ?? all);
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  async function remove(share: OwnerShare) {
    const secret = requirePassword();
    if (!secret) return;
    setBusy(true);
    setError(null);
    try {
      await ownerFetch(`/api/ids/shares/${share.token}`, secret, "DELETE").catch((err) => {
        if (errorKind(err) !== "fehlt") throw err;
      });
      setShares((all) => all?.filter((s) => s.token !== share.token) ?? all);
      setConfirm(null);
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <details
      className="mt-2 border-t border-line pt-2"
      onToggle={(e) => {
        if (e.currentTarget.open && !loaded.current) void load();
      }}
    >
      <summary className="flex min-h-11 cursor-pointer items-center font-semibold">
        {t.links} ({shares ? shares.length : track.shares.length})
      </summary>
      <p className="text-sm text-muted">{t.linksHinweis}</p>

      {shares && !shares.length ? <p className="mt-3 text-sm text-muted">{t.keineLinks}</p> : null}
      <ul className="mt-3 space-y-3">
        {shares?.map((share) => (
          <li key={share.token} className="rounded-lg border border-line p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="break-words font-semibold">{share.label}</p>
                <p className="mt-1 text-sm">
                  <span className={share.status === "aktiv" ? "text-accent-2" : "text-danger"}>{t.status[share.status]}</span>
                  <span className="text-muted">
                    {" · "}
                    {share.expiresAt ? `${t.ablaeuft} ${formatDate(share.expiresAt)}` : t.nieAb}
                    {share.download ? ` · ${t.mitDownload}` : ""}
                  </span>
                </p>
                <p className="mt-1 text-sm text-muted">
                  <StatLine stats={stats} stat={stats?.shares[share.token]} />
                </p>
              </div>
              <CopyLinkButton path={`/s/${share.token}`} title={share.label} />
            </div>
            {confirm === share.token ? (
              <div role="group" aria-label={`${t.linkLoeschen}: ${share.label}`} className="mt-2 flex flex-wrap gap-3">
                <button type="button" autoFocus disabled={busy} className="btn btn-sm btn-ghost" onClick={() => setConfirm(null)}>{t.abbrechen}</button>
                <button type="button" disabled={busy} className="btn btn-sm bg-danger text-accent-ink" onClick={() => remove(share)}>{t.linkLoeschenJa}</button>
              </div>
            ) : (
              <div className="mt-2 flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={busy}
                  className="btn btn-sm btn-ghost"
                  aria-label={`${share.status === "widerrufen" ? t.aktivieren : t.widerrufen}: ${share.label}`}
                  onClick={() => revoke(share, share.status !== "widerrufen")}
                >
                  {share.status === "widerrufen" ? t.aktivieren : t.widerrufen}
                </button>
                <button type="button" disabled={busy} className="btn btn-sm btn-ghost" aria-label={`${t.linkLoeschen}: ${share.label}`} onClick={() => setConfirm(share.token)}>
                  {t.loeschen}
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>

      <form onSubmit={create} className="mt-4 space-y-3">
        <label className="block">
          <span className="label">{t.linkName}</span>
          <input name="label" maxLength={LABEL_MAX} required className="field" />
        </label>
        <label className="block">
          <span className="label">{t.linkAblauf}</span>
          <input name="expiresAt" type="date" className="field" />
        </label>
        <label className="flex min-h-11 items-center gap-3">
          <input name="download" type="checkbox" className="size-5" />
          {t.linkDownload}
        </label>
        <button type="submit" disabled={busy} className="btn btn-sm btn-lime">{t.linkAnlegen}</button>
      </form>
      {error ? <p role="alert" className="mt-3 text-danger">{error}</p> : null}
    </details>
  );
}
