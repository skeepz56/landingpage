"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { texte } from "@/content/texte";
import { errorKind, ownerFetch } from "@/lib/owner-api";
import { audioFileProblem, uploadAudioFile } from "@/lib/upload-client";
import { decodeAudio } from "@/lib/waveform";
import { VERSION_NOTE_MAX, formatFromName, versionPathFor } from "@/lib/wip-format";
import type { OwnerTrack, OwnerVersion } from "@/lib/types";

const t = texte.verwaltung;
const tu = texte.upload;

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("de-DE", { day: "2-digit", month: "short", year: "numeric", timeZone: "Europe/Berlin" });

/** Fehler beim Lesen der Datei tragen ihren Text selbst. */
class FileError extends Error {}

type Phase = "idle" | "analyse" | "laedt" | "speichern";

function warnBeforeLeave(event: BeforeUnloadEvent) {
  event.preventDefault();
  event.returnValue = "";
}

/** Versionen eines Tracks: neue hochladen, zur aktuellen machen, ältere löschen. */
export function TrackVersions({
  track,
  requirePassword,
  announce,
  onChanged,
}: {
  track: OwnerTrack;
  requirePassword: () => string | null;
  announce: (text: string) => void;
  onChanged: (track: OwnerTrack) => void;
}) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<number | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const uploading = phase !== "idle";
  const base = `/api/ids/tracks/${track.slug}/versions`;

  // Während des Uploads warnen, wenn die Seite geschlossen wird.
  useEffect(() => {
    if (!uploading) return;
    window.addEventListener("beforeunload", warnBeforeLeave);
    return () => window.removeEventListener("beforeunload", warnBeforeLeave);
  }, [uploading]);

  function fail(err: unknown) {
    const kind = errorKind(err);
    setError(
      kind === "passwort" ? t.fehler.passwort
        : kind === "netz" ? t.fehler.netz
        : kind === "angaben" ? tu.fehler.angaben
        : kind === "konflikt" ? t.fehler.versionKonflikt
        : kind === "fehlt" ? t.fehler.fehlt
        : t.fehler.speicher,
    );
  }

  async function upload(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const file = data.get("file");
    const note = String(data.get("note") ?? "").trim();
    if (!(file instanceof File) || !file.size) return setError(tu.fehler.leer);
    const problem = audioFileProblem(file);
    if (problem) return setError(tu.fehler[problem]);
    if (note.length > VERSION_NOTE_MAX) return setError(tu.fehler.angaben);
    const secret = requirePassword();
    if (!secret) return;
    const format = formatFromName(file.name)!;
    const n = track.nextVersion;

    setError(null);
    setProgress(0);
    try {
      setPhase("analyse");
      const buffer = await file.arrayBuffer().catch(() => {
        throw new FileError(tu.fehler.unlesbar);
      });
      // Wie beim Erstupload im Browser; AIFF u. Ä. bleibt ohne Waveform.
      const analysis = await decodeAudio(buffer).catch(() => null);
      setPhase("laedt");
      await uploadAudioFile({ path: versionPathFor(track.slug, n, format), file, format, secret, onProgress: setProgress });
      setPhase("speichern");
      const res = await ownerFetch("/api/ids/upload", secret, "PUT", {
        slug: track.slug,
        format,
        version: n,
        note,
        duration: analysis?.duration,
        waveform: analysis?.waveform,
        loudness: analysis?.waveform.loudness,
      });
      const body = (await res.json()) as { track: OwnerTrack };
      onChanged(body.track);
      announce(`${t.versionGespeichert}: v${n}`);
      form.reset();
    } catch (err) {
      if (err instanceof FileError) setError(err.message);
      else fail(err);
    } finally {
      setPhase("idle");
    }
  }

  async function change(n: number, method: "PATCH" | "DELETE", message: string) {
    const secret = requirePassword();
    if (!secret) return;
    setBusy(true);
    setError(null);
    try {
      const res = await ownerFetch(`${base}/${n}`, secret, method, method === "PATCH" ? { current: true } : undefined);
      onChanged(((await res.json()) as { track: OwnerTrack }).track);
      announce(message);
      setConfirm(null);
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  const label = (v: OwnerVersion) => `v${v.n}`;

  return (
    <details className="mt-2 border-t border-line pt-2">
      <summary className="flex min-h-11 cursor-pointer items-center font-semibold">
        {t.versionen} ({track.versions.length})
      </summary>
      <p className="text-sm text-muted">{t.versionenHinweis}</p>

      <ul className="mt-3 space-y-3">
        {[...track.versions].reverse().map((v) => {
          const isCurrent = v.n === track.current;
          return (
            <li key={v.n} className="rounded-lg border border-line p-3">
              <p className="font-semibold">
                <span className="font-mono">{label(v)}</span>
                {isCurrent ? <span className="ml-2 text-accent-2">{t.versionAktuell}</span> : null}
              </p>
              <p className="mt-1 font-mono text-xs text-muted">
                {v.format.toUpperCase()} · {formatDate(v.uploadedAt)}
              </p>
              {v.note ? <p className="mt-1 break-words text-sm">{v.note}</p> : null}
              {confirm === v.n ? (
                <div role="group" aria-label={`${t.versionLoeschen}: ${label(v)}`} className="mt-2">
                  <p className="text-sm text-muted">{t.versionLoeschenFolge}</p>
                  <div className="mt-2 flex flex-wrap gap-3">
                    <button type="button" autoFocus disabled={busy} className="btn btn-sm btn-ghost" onClick={() => setConfirm(null)}>{t.abbrechen}</button>
                    <button type="button" disabled={busy} className="btn btn-sm bg-danger text-accent-ink" onClick={() => change(v.n, "DELETE", `${t.versionGeloescht}: ${label(v)}`)}>
                      {t.versionLoeschenJa}
                    </button>
                  </div>
                </div>
              ) : !isCurrent ? (
                <div className="mt-2 flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={busy || uploading}
                    className="btn btn-sm btn-ghost"
                    aria-label={`${t.versionAktuellMachen}: ${label(v)}`}
                    onClick={() => change(v.n, "PATCH", `${label(v)} ${t.versionJetztAktuell}`)}
                  >
                    {t.versionAktuellMachen}
                  </button>
                  <button
                    type="button"
                    disabled={busy || uploading}
                    className="btn btn-sm btn-ghost"
                    aria-label={`${t.versionLoeschen}: ${label(v)}`}
                    onClick={() => setConfirm(v.n)}
                  >
                    {t.loeschen}
                  </button>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>

      <form ref={formRef} onSubmit={upload} className="mt-4 space-y-3">
        <fieldset disabled={uploading} className="min-w-0 space-y-3 disabled:opacity-70">
          <legend className="label">{t.versionNeu}</legend>
          <label className="block">
            <span className="label">{t.versionDatei}</span>
            <input name="file" type="file" required accept=".mp3,.wav,.wave,.aif,.aiff,.flac,.ogg,.oga,.m4a,.mp4" className="file-input block w-full text-sm text-muted" />
          </label>
          <label className="block">
            <span className="label">{t.versionNotiz}</span>
            <input name="note" maxLength={VERSION_NOTE_MAX} className="field" />
          </label>
        </fieldset>
        {phase === "laedt" ? (
          <progress max={100} value={progress} aria-label={`${t.versionFortschritt}: v${track.nextVersion}`} className="w-full" />
        ) : null}
        {uploading ? (
          <p role="status" className="text-sm font-semibold text-muted">
            {phase === "analyse" ? t.versionAnalyse : phase === "laedt" ? `${t.versionLaedt} ${progress} %` : t.versionSpeichert}
          </p>
        ) : null}
        <button type="submit" disabled={uploading || busy} className="btn btn-sm btn-lime">{t.versionHochladen}</button>
      </form>
      {error ? <p role="alert" className="mt-3 text-danger">{error}</p> : null}
    </details>
  );
}
