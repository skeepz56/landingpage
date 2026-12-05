"use client";

import { useState } from "react";

export function UploadForm() {
  const [token, setToken] = useState("");
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [download, setDownload] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    if (!file) { setError("Bitte eine Audio-Datei wählen."); return; }
    if (!token) { setError("Verfizierung erforderlich."); return; }
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      if (title.trim()) fd.append("title", title.trim());
      if (notes.trim()) fd.append("notes", notes.trim());
      fd.append("download", String(download));
      const res = await fetch("/api/ids/upload", {
        method: "POST",
        headers: { authorization: `Bearer ${token}` },
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error ?? `Fehler ${res.status}`); return; }
      setResult(data.shareUrl ?? "");
    } catch {
      setError("Upload fehlgeschlagen.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <div>
        <label className="meta mb-1.5 block" htmlFor="up-token">Verfizierung (Owner-Token)</label>
        <input id="up-token" type="password" value={token} onChange={(e) => setToken(e.target.value)}
          autoComplete="off" className="field" placeholder="Token" />
      </div>

      <div>
        <label className="meta mb-1.5 block" htmlFor="up-file">Audio (MP3/WAV/AIFF/FLAC/OGG/M4A, max 50 MB)</label>
        <input id="up-file" type="file" accept="audio/*,.mp3,.wav,.aif,.aiff,.flac,.ogg,.m4a"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="file-input block w-full text-sm text-muted" />
      </div>

      <div>
        <label className="meta mb-1.5 block" htmlFor="up-title">Titel (optional)</label>
        <input id="up-title" value={title} onChange={(e) => setTitle(e.target.value)} className="field" />
      </div>

      <div>
        <label className="meta mb-1.5 block" htmlFor="up-notes">Notizen (optional)</label>
        <textarea id="up-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className="field" />
      </div>

      <label className="flex items-center gap-2 text-sm text-muted">
        <input type="checkbox" checked={download} onChange={(e) => setDownload(e.target.checked)} className="size-4 accent-[var(--color-accent-2)]" />
        Download erlauben
      </label>

      <button type="submit" disabled={busy} className="btn btn-primary disabled:pointer-events-none disabled:opacity-60">
        {busy ? "Lädt hoch…" : "Hochladen & Link erstellen"}
      </button>

      <p role="status" aria-live="polite" className="sr-only">{result ? `Erstellt: ${result}` : ""}</p>
      {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
      {result ? (
        <div className="rounded-xl border border-line bg-bg/60 p-4 text-sm">
          <p className="meta">Share-Link (öffentlich, nicht indexiert)</p>
          <p className="mt-2 break-all font-mono text-accent">{result}</p>
          <button type="button" onClick={() => navigator.clipboard?.writeText(result)} className="btn btn-ghost mt-3 h-9 min-h-0 px-3 text-xs">
            Kopieren
          </button>
        </div>
      ) : null}
    </form>
  );
}
