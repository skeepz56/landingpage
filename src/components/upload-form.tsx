"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { upload } from "@vercel/blob/client";
import { decodeAudio } from "@/lib/waveform";
import { AUDIO_TYPES, MAX_UPLOAD_BYTES, audioPathFor, formatFromName } from "@/lib/wip-format";
import { ShareButton } from "@/components/share-button";

export function UploadForm() {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ url: string; title: string } | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const password = String(data.get("password") ?? "");
    const file = data.get("file") as File;
    const format = file?.size ? formatFromName(file.name) : null;
    setError(null);
    setDone(null);
    if (!password) return setError("Bitte das Passwort eingeben.");
    if (!format) return setError("Bitte eine MP3-, WAV-, AIFF-, FLAC-, OGG- oder M4A-Datei wählen.");
    if (file.size > MAX_UPLOAD_BYTES) return setError("Die Datei ist größer als 200 MB.");

    const title = String(data.get("title") ?? "").trim() || file.name.replace(/\.[^.]+$/, "");
    const slug = crypto.randomUUID();
    const headers = { authorization: `Bearer ${password}` };
    try {
      setBusy("Waveform wird berechnet…");
      // AIFF kann nicht jeder Browser lesen; dann bleibt der Track ohne Waveform.
      const analysis = await file.arrayBuffer().then(decodeAudio).catch(() => null);

      setBusy("Lädt hoch… 0 %");
      await upload(audioPathFor(slug, format), file, {
        access: "private",
        handleUploadUrl: "/api/ids/upload",
        contentType: AUDIO_TYPES[format],
        headers,
        multipart: file.size > 8 * 1024 * 1024,
        onUploadProgress: ({ percentage }) => setBusy(`Lädt hoch… ${Math.round(percentage)} %`),
      });

      setBusy("Speichern…");
      const res = await fetch("/api/ids/upload", {
        method: "PUT",
        headers: { ...headers, "content-type": "application/json" },
        body: JSON.stringify({
          slug,
          format,
          title,
          notes: data.get("notes"),
          download: data.get("download") === "on",
          duration: analysis?.duration,
          waveform: analysis?.waveform,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? `Fehler ${res.status}`);
      setDone({ url: new URL(new URL(body.shareUrl, location.origin).pathname, location.origin).href, title });
      form.reset();
    } catch (err) {
      console.error(err);
      setError("Upload fehlgeschlagen. Passwort prüfen und erneut versuchen.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <label className="block">
        <span className="label">Passwort</span>
        <input name="password" type="password" autoComplete="current-password" className="field" />
      </label>
      <label className="block">
        <span className="label">Audiodatei (bis 200 MB)</span>
        <input name="file" type="file" accept=".mp3,.wav,.wave,.aif,.aiff,.flac,.ogg,.oga,.m4a,.mp4" className="file-input block w-full text-sm text-muted" />
      </label>
      <label className="block">
        <span className="label">Titel (sonst Dateiname)</span>
        <input name="title" maxLength={200} className="field" />
      </label>
      <label className="block">
        <span className="label">Notiz für Hörer (optional)</span>
        <textarea name="notes" rows={3} maxLength={1000} className="field" />
      </label>
      <label className="flex min-h-11 items-center gap-3">
        <input name="download" type="checkbox" className="size-5 accent-[var(--color-accent-2)]" />
        Download erlauben
      </label>
      <button type="submit" disabled={!!busy} className="btn btn-lime">
        {busy ?? "Hochladen"}
      </button>

      <p role="status" className="sr-only">{busy ?? (done ? "Hochgeladen" : "")}</p>
      {error ? <p role="alert" className="text-danger">{error}</p> : null}
      {done ? (
        <div className="rounded-lg border border-accent-2 p-4">
          <p className="font-semibold">Hochgeladen. Dein Link für Freunde:</p>
          <p className="mt-2 break-all font-mono text-sm text-accent-2">{done.url}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <ShareButton path={new URL(done.url).pathname} title={done.title} />
            <Link href="/ids" className="btn btn-ghost btn-sm">Zur Playlist</Link>
          </div>
        </div>
      ) : null}
    </form>
  );
}
