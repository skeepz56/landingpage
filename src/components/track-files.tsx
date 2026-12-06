"use client";

import { useEffect, useState, type FormEvent } from "react";
import { texte } from "@/content/texte";
import { errorKind, ownerFetch } from "@/lib/owner-api";
import { uploadBlobFile } from "@/lib/upload-client";
import { FILES_MAX, FILE_MAX_BYTES, FILE_TYPES, fileExtOf, filePathFor, formatBytes, sanitizeFileName } from "@/lib/wip-format";
import type { OwnerFile, OwnerTrack } from "@/lib/types";

const t = texte.verwaltung;
const tf = texte.dateien;

type Phase = "idle" | "laedt" | "speichern";

function warnBeforeLeave(event: BeforeUnloadEvent) {
  event.preventDefault();
  event.returnValue = "";
}

/** Anhänge eines Tracks (WAV-Master, MP3, Stems-ZIP …): hochladen, für Hörer freigeben, löschen. */
export function TrackFiles({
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
  const [confirm, setConfirm] = useState<string | null>(null);
  const uploading = phase !== "idle";
  const base = `/api/ids/tracks/${track.slug}/files`;

  useEffect(() => {
    if (!uploading) return;
    window.addEventListener("beforeunload", warnBeforeLeave);
    return () => window.removeEventListener("beforeunload", warnBeforeLeave);
  }, [uploading]);

  function fail(err: unknown) {
    const kind = errorKind(err);
    setError(kind === "passwort" ? t.fehler.passwort : kind === "netz" ? t.fehler.netz : kind === "angaben" || kind === "konflikt" ? tf.fehler.angaben : t.fehler.speicher);
  }

  async function upload(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const file = new FormData(form).get("file");
    if (!(file instanceof File) || !file.size) return setError(tf.fehler.leer);
    const name = sanitizeFileName(file.name);
    const ext = name ? fileExtOf(name) : null;
    if (!name || !ext) return setError(tf.fehler.format);
    if (file.size > FILE_MAX_BYTES) return setError(tf.fehler.zuGross);
    if (track.files.length >= FILES_MAX && !track.files.some((f) => f.name === name)) return setError(tf.fehler.zuViele);
    const secret = requirePassword();
    if (!secret) return;

    setError(null);
    setProgress(0);
    try {
      setPhase("laedt");
      await uploadBlobFile({ path: filePathFor(track.slug, name), file, contentType: FILE_TYPES[ext], secret, onProgress: setProgress });
      setPhase("speichern");
      const res = await ownerFetch(base, secret, "POST", { name });
      onChanged(((await res.json()) as { track: OwnerTrack }).track);
      announce(`${tf.hochgeladen}: ${name}`);
      form.reset();
    } catch (err) {
      fail(err);
    } finally {
      setPhase("idle");
    }
  }

  async function change(file: OwnerFile, method: "PATCH" | "DELETE", message: string) {
    const secret = requirePassword();
    if (!secret) return;
    setBusy(true);
    setError(null);
    try {
      const res = await ownerFetch(`${base}/${encodeURIComponent(file.name)}`, secret, method, method === "PATCH" ? { downloadable: !file.downloadable } : undefined);
      onChanged(((await res.json()) as { track: OwnerTrack }).track);
      announce(message);
      setConfirm(null);
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="mt-2 border-t border-line pt-2">
      <summary className="flex min-h-11 cursor-pointer items-center font-semibold">
        {tf.titel} ({track.files.length})
      </summary>
      <p className="text-sm text-muted">{tf.hinweis}</p>

      {!track.files.length ? <p className="mt-3 text-sm text-muted">{tf.keine}</p> : null}
      <ul className="mt-3 space-y-3">
        {track.files.map((f) => (
          <li key={f.name} className="rounded-lg border border-line p-3">
            <p className="break-all font-mono text-sm font-semibold">{f.name}</p>
            <p className="mt-1 text-sm">
              <span className="font-mono text-xs text-muted">{formatBytes(f.sizeBytes)}</span>
              {" · "}
              <span className={f.downloadable ? "text-accent-2" : "text-muted"}>{f.downloadable ? tf.freigegeben : tf.nichtFreigegeben}</span>
            </p>
            {confirm === f.name ? (
              <div role="group" aria-label={`${tf.loeschen}: ${f.name}`} className="mt-2">
                <p className="text-sm text-muted">{tf.loeschenFolge}</p>
                <div className="mt-2 flex flex-wrap gap-3">
                  <button type="button" autoFocus disabled={busy} className="btn btn-sm btn-ghost" onClick={() => setConfirm(null)}>{t.abbrechen}</button>
                  <button type="button" disabled={busy} className="btn btn-sm bg-danger text-accent-ink" onClick={() => change(f, "DELETE", `${tf.geloescht}: ${f.name}`)}>{tf.loeschenJa}</button>
                </div>
              </div>
            ) : (
              <div className="mt-2 flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={busy || uploading}
                  className="btn btn-sm btn-ghost"
                  aria-pressed={f.downloadable}
                  aria-label={`${tf.freigeben}: ${f.name}`}
                  onClick={() => change(f, "PATCH", `${f.name}: ${f.downloadable ? tf.nichtFreigegeben : tf.freigegeben}`)}
                >
                  {tf.freigeben}
                </button>
                <button type="button" disabled={busy || uploading} className="btn btn-sm btn-ghost" aria-label={`${tf.loeschen}: ${f.name}`} onClick={() => setConfirm(f.name)}>
                  {t.loeschen}
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>

      <form onSubmit={upload} className="mt-4 space-y-3">
        <fieldset disabled={uploading} className="min-w-0 space-y-3 disabled:opacity-70">
          <legend className="label">{tf.neu}</legend>
          <label className="block">
            <span className="label">{tf.datei}</span>
            <input name="file" type="file" required accept=".wav,.wave,.mp3,.flac,.aif,.aiff,.zip" className="file-input block w-full text-sm text-muted" />
          </label>
        </fieldset>
        {phase === "laedt" ? <progress max={100} value={progress} aria-label={tf.fortschritt} className="w-full" /> : null}
        {uploading ? (
          <p role="status" className="text-sm font-semibold text-muted">
            {phase === "laedt" ? `${tf.laedt} ${progress} %` : tf.speichert}
          </p>
        ) : null}
        <button type="submit" disabled={uploading || busy} className="btn btn-sm btn-lime">{tf.hochladen}</button>
      </form>
      {error ? <p role="alert" className="mt-3 text-danger">{error}</p> : null}
    </details>
  );
}
