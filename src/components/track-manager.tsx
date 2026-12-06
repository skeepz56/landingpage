"use client";

import { useRef, useState, type Dispatch, type FormEvent, type SetStateAction } from "react";
import { CopyLinkButton } from "@/components/share-button";
import { texte } from "@/content/texte";
import { errorKind, ownerFetch } from "@/lib/owner-api";
import {
  LYRICS_MAX,
  NOTES_MAX,
  STATUSES,
  TITLE_MAX,
  creditsFromText,
  creditsToText,
  isStatus,
  isVideoId,
  markersFromText,
  markersToText,
} from "@/lib/wip-format";
import { TrackLinks, StatLine } from "@/components/track-links";
import { TrackFiles } from "@/components/track-files";
import { TrackVersions } from "@/components/track-versions";
import type { OwnerStats, OwnerTrack } from "@/lib/types";

const t = texte.verwaltung;

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("de-DE", { day: "2-digit", month: "short", year: "numeric", timeZone: "Europe/Berlin" });

function message(error: unknown): string {
  const kind = errorKind(error);
  return kind === "konflikt" ? t.fehler.speicher : t.fehler[kind];
}

interface Props {
  tracks: OwnerTrack[] | null;
  setTracks: Dispatch<SetStateAction<OwnerTrack[] | null>>;
  requirePassword: () => string | null;
  stats: OwnerStats | null;
}

export function TrackManager({ tracks, setTracks, requirePassword, stats }: Props) {
  const [announcement, setAnnouncement] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);

  return (
    <section aria-labelledby="tracks-heading" className="player p-5 sm:p-7">
      <h2 id="tracks-heading" ref={headingRef} tabIndex={-1} className="text-2xl">
        {t.titel}
        {tracks ? ` (${tracks.length})` : ""}
      </h2>
      {tracks && stats?.connected ? (
        <p className="mt-2 text-sm text-muted">
          {t.gesamt}: {tracks.reduce((sum, x) => sum + (stats.tracks[x.slug]?.plays ?? 0), 0)} {t.plays}
        </p>
      ) : null}
      {!tracks ? (
        <p className="mt-3 text-muted">{t.hinweis}</p>
      ) : !tracks.length ? (
        <p className="mt-3 text-muted">{t.leer}</p>
      ) : (
        <ul className="mt-5 space-y-4">
          {tracks.map((track) => (
            <TrackItem
              key={track.slug}
              track={track}
              stats={stats}
              requirePassword={requirePassword}
              announce={setAnnouncement}
              onSaved={(next) => setTracks((all) => all?.map((x) => (x.slug === next.slug ? next : x)) ?? all)}
              onDeleted={() => {
                setTracks((all) => all?.filter((x) => x.slug !== track.slug) ?? all);
                // Der Knopf mit dem Fokus verschwindet mit dem Eintrag.
                headingRef.current?.focus();
              }}
            />
          ))}
        </ul>
      )}
      <p role="status" className="sr-only">{announcement}</p>
    </section>
  );
}

function TrackItem({
  track,
  stats,
  requirePassword,
  announce,
  onSaved,
  onDeleted,
}: {
  track: OwnerTrack;
  stats: OwnerStats | null;
  requirePassword: () => string | null;
  announce: (text: string) => void;
  onSaved: (track: OwnerTrack) => void;
  onDeleted: () => void;
}) {
  const [mode, setMode] = useState<"view" | "edit" | "delete">("view");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Welcher Knopf nach dem Schließen wieder den Fokus bekommt. */
  const returnTo = useRef<"edit" | "delete" | null>(null);
  const path = `/stash/wip/${track.slug}`;

  const restoreFocus = (name: "edit" | "delete") => (button: HTMLButtonElement | null) => {
    if (button && returnTo.current === name) {
      returnTo.current = null;
      button.focus();
    }
  };

  function close() {
    returnTo.current = mode === "view" ? null : mode;
    setMode("view");
    setError(null);
  }

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const secret = requirePassword();
    if (!secret) return;
    const data = new FormData(e.currentTarget);
    const title = String(data.get("title")).trim();
    if (!title) return setError(t.fehler.angaben);
    const status = String(data.get("status"));
    const videoId = String(data.get("releasedVideoId")).trim();
    if (!isStatus(status)) return setError(t.fehler.angaben);
    if (videoId && !isVideoId(videoId)) return setError(t.fehler.videoId);
    const credits = creditsFromText(String(data.get("credits")));
    if (!credits) return setError(t.fehler.credits);
    const markers = markersFromText(String(data.get("markers")));
    if (!markers) return setError(t.fehler.marker);
    setBusy(true);
    setError(null);
    try {
      const res = await ownerFetch(`/api/ids/tracks/${track.slug}`, secret, "PATCH", {
        title,
        notes: String(data.get("notes")),
        download: data.get("download") === "on",
        listed: data.get("listed") === "on",
        openLink: data.get("openLink") === "on",
        status,
        releasedVideoId: videoId,
        lyrics: String(data.get("lyrics")),
        credits,
        markers,
      });
      const body = (await res.json()) as { track: OwnerTrack };
      onSaved(body.track);
      announce(`${t.gespeichert}: ${body.track.title}`);
      close();
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    const secret = requirePassword();
    if (!secret) return;
    setBusy(true);
    setError(null);
    try {
      await ownerFetch(`/api/ids/tracks/${track.slug}`, secret, "DELETE");
    } catch (err) {
      // Schon weg ist auch gelöscht.
      if (errorKind(err) !== "fehlt") {
        setError(message(err));
        setBusy(false);
        return;
      }
    }
    announce(`${t.geloescht}: ${track.title}`);
    onDeleted();
  }

  return (
    <li
      className="panel p-4"
      onKeyDown={(e) => {
        if (e.key === "Escape" && mode !== "view" && !busy) close();
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="break-words text-lg">{track.title}</h3>
          <p className="mt-1 font-mono text-xs text-muted">
            {texte.stash.status[track.status]} · {track.format.toUpperCase()} · {formatDate(track.uploadedAt)}
            {track.versions.length > 1 ? ` · v${track.current} (${track.versions.length} ${t.versionen})` : ""}
          </p>
          <p className="mt-1 text-sm">
            <span className={track.listed ? "text-muted" : "font-semibold text-accent-3"}>{track.listed ? t.inPlaylist : t.nurLink}</span>
            {track.download ? <span className="text-muted"> · {t.mitDownload}</span> : null}
            {track.openLink ? null : <span className="font-semibold text-accent-3"> · {t.gesperrt}</span>}
          </p>
          <p className="mt-1 text-sm text-muted">
            <StatLine stats={stats} stat={stats?.tracks[track.slug]} />
          </p>
        </div>
        <CopyLinkButton path={path} title={track.title} />
      </div>
      <a href={path} className="inline-flex min-h-11 items-center break-all font-mono text-xs text-accent-2 underline">
        {path}
      </a>

      {mode === "edit" ? (
        <form onSubmit={save} className="mt-3 space-y-3 border-t border-line pt-4">
          <label className="block">
            <span className="label">{texte.upload.titelFeld}</span>
            <input name="title" defaultValue={track.title} maxLength={TITLE_MAX} autoFocus required className="field" />
          </label>
          <label className="block">
            <span className="label">{texte.upload.notiz}</span>
            <textarea name="notes" defaultValue={track.notes ?? ""} rows={3} maxLength={NOTES_MAX} className="field" />
          </label>
          <div className="flex flex-wrap gap-3">
            <label className="block basis-40">
              <span className="label">{t.statusFeld}</span>
              <select name="status" defaultValue={track.status} className="field">
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {texte.stash.status[s]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block min-w-0 flex-1 basis-56">
              <span className="label">{t.videoId}</span>
              <input name="releasedVideoId" defaultValue={track.releasedVideoId ?? ""} maxLength={11} spellCheck={false} className="field font-mono" />
            </label>
          </div>
          <label className="block">
            <span className="label">{t.lyrics}</span>
            <textarea name="lyrics" defaultValue={track.lyrics ?? ""} rows={5} maxLength={LYRICS_MAX} className="field" />
          </label>
          <label className="block">
            <span className="label">{t.credits}</span>
            <textarea name="credits" defaultValue={creditsToText(track.credits)} rows={3} spellCheck={false} className="field" />
          </label>
          <label className="block">
            <span className="label">{t.marker}</span>
            <textarea name="markers" defaultValue={markersToText(track.markers)} rows={3} spellCheck={false} className="field font-mono" />
          </label>
          <div className="flex flex-wrap gap-x-6">
            <label className="flex min-h-11 items-center gap-3">
              <input name="download" type="checkbox" defaultChecked={track.download} className="size-5" />
              {texte.upload.download}
            </label>
            <label className="flex min-h-11 items-center gap-3">
              <input name="listed" type="checkbox" defaultChecked={track.listed} className="size-5" />
              {texte.upload.sichtbar}
            </label>
            <label className="flex min-h-11 items-center gap-3">
              <input name="openLink" type="checkbox" defaultChecked={track.openLink} className="size-5" />
              {t.offenerLink}
            </label>
          </div>
          <p className="text-sm text-muted">{t.offenerLinkHinweis}</p>
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={busy} className="btn btn-sm btn-lime">{t.speichern}</button>
            <button type="button" disabled={busy} className="btn btn-sm btn-ghost" onClick={close}>{t.abbrechen}</button>
          </div>
        </form>
      ) : mode === "delete" ? (
        <div role="group" aria-labelledby={`del-${track.slug}`} aria-describedby={`del-info-${track.slug}`} className="mt-3 rounded-lg border border-danger p-4">
          <p id={`del-${track.slug}`} className="break-words font-semibold">
            „{track.title}“ {t.loeschenFrage}
          </p>
          <p id={`del-info-${track.slug}`} className="mt-1 text-sm text-muted">{t.loeschenFolge}</p>
          <div className="mt-3 flex flex-wrap gap-3">
            {/* Fokus auf "Abbrechen": ein versehentliches Enter löscht nichts. */}
            <button type="button" autoFocus disabled={busy} className="btn btn-sm btn-ghost" onClick={close}>{t.abbrechen}</button>
            <button type="button" disabled={busy} className="btn btn-sm bg-danger text-accent-ink" onClick={remove}>{t.loeschenJa}</button>
          </div>
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap gap-3">
          <button ref={restoreFocus("edit")} type="button" className="btn btn-sm btn-ghost" aria-label={`${t.bearbeiten}: ${track.title}`} onClick={() => setMode("edit")}>
            {t.bearbeiten}
          </button>
          <button ref={restoreFocus("delete")} type="button" className="btn btn-sm btn-ghost" aria-label={`${t.loeschen}: ${track.title}`} onClick={() => setMode("delete")}>
            {t.loeschen}
          </button>
        </div>
      )}
      {error ? <p role="alert" className="mt-3 text-danger">{error}</p> : null}
      {mode === "view" ? <TrackVersions track={track} requirePassword={requirePassword} announce={announce} onChanged={onSaved} /> : null}
      {mode === "view" ? <TrackFiles track={track} requirePassword={requirePassword} announce={announce} onChanged={onSaved} /> : null}
      {mode === "view" ? <TrackLinks track={track} stats={stats} requirePassword={requirePassword} announce={announce} /> : null}
    </li>
  );
}
