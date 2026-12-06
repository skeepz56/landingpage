"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type DragEvent } from "react";
import { upload } from "@vercel/blob/client";
import { ShareButton } from "@/components/share-button";
import { texte } from "@/content/texte";
import { ApiError, authHeaders, errorKind, ownerFetch } from "@/lib/owner-api";
import { decodeAudio } from "@/lib/waveform";
import { AUDIO_TYPES, MAX_UPLOAD_BYTES, NOTES_MAX, TITLE_MAX, audioPathFor, formatFromName } from "@/lib/wip-format";

const t = texte.upload;
const ACCEPT = ".mp3,.wav,.wave,.aif,.aiff,.flac,.ogg,.oga,.m4a,.mp4";

type Status = "ungueltig" | "bereit" | "wartet" | "analyse" | "laedt" | "speichern" | "raeumtAuf" | "fehler" | "fertig";

interface Row {
  /** Zugleich Kennung des Tracks: ein neuer Versuch nutzt dieselbe und erzeugt kein Duplikat. */
  slug: string;
  file: File;
  title: string;
  notes: string;
  download: boolean;
  listed: boolean;
  status: Status;
  progress: number;
  error?: string;
  /** Es wurde schon etwas in den Speicher geschickt. */
  touched: boolean;
  /** Audio liegt vollständig im Speicher; ein neuer Versuch speichert nur noch die Angaben. */
  uploaded: boolean;
}

const BUSY: Status[] = ["analyse", "laedt", "speichern", "raeumtAuf"];
const baseName = (name: string) => name.replace(/\.[^.]+$/, "").slice(0, TITLE_MAX);

function fileProblem(file: File): string | undefined {
  if (!formatFromName(file.name)) return t.fehler.format;
  if (!file.size) return t.fehler.leer;
  if (file.size > MAX_UPLOAD_BYTES) return t.fehler.zuGross;
}

function warnBeforeLeave(event: BeforeUnloadEvent) {
  event.preventDefault();
  event.returnValue = "";
}

/** Fehler beim Datei-Lesen tragen ihren Text selbst, alle anderen kommen vom Speicher oder Netz. */
class FileError extends Error {}

function message(error: unknown): string {
  if (error instanceof FileError) return error.message;
  const kind = errorKind(error);
  return kind === "passwort" || kind === "netz" || kind === "angaben" ? t.fehler[kind] : t.fehler.speicher;
}

export function BulkUpload({
  password,
  requirePassword,
  onChanged,
}: {
  password: string;
  requirePassword: () => string | null;
  onChanged: () => void;
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [defaults, setDefaults] = useState({ download: false, listed: true });
  const [running, setRunning] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  // Die Warteschlange läuft über viele Renderings und braucht immer den aktuellen Stand.
  const rowsRef = useRef<Row[]>([]);
  const runningRef = useRef(false);
  const passwordRef = useRef(password);
  const changedRef = useRef(onChanged);
  useEffect(() => {
    passwordRef.current = password;
    changedRef.current = onChanged;
  });

  function commit(next: (all: Row[]) => Row[]) {
    rowsRef.current = next(rowsRef.current);
    setRows(rowsRef.current);
  }
  const patch = (slug: string, changes: Partial<Row>) =>
    commit((all) => all.map((r) => (r.slug === slug ? { ...r, ...changes } : r)));

  function addFiles(files: FileList | null) {
    if (!files?.length) return;
    const added = Array.from(files, (file): Row => {
      const error = fileProblem(file);
      return {
        slug: crypto.randomUUID(),
        file,
        title: baseName(file.name),
        notes: "",
        ...defaults,
        status: error ? "ungueltig" : "bereit",
        progress: 0,
        error,
        touched: false,
        uploaded: false,
      };
    });
    commit((all) => [...all, ...added]);
    setAnnouncement(`${rowsRef.current.length} ${t.hinzugefuegt}`);
  }

  function setForAll(changes: Partial<typeof defaults>) {
    setDefaults((d) => ({ ...d, ...changes }));
    commit((all) => all.map((r) => (r.status === "fertig" || BUSY.includes(r.status) ? r : { ...r, ...changes })));
  }

  async function uploadRow(row: Row, secret: string) {
    const { slug, file } = row;
    const format = formatFromName(file.name)!; // ungültige Dateien kommen nie in die Warteschlange
    const headers = authHeaders(secret);

    patch(slug, { status: "analyse", progress: 0, error: undefined });
    // Erst jetzt lesen, damit nie mehrere große Dateien gleichzeitig im Speicher liegen.
    const buffer = await file.arrayBuffer().catch(() => {
      throw new FileError(t.fehler.unlesbar);
    });
    // AIFF kann nicht jeder Browser lesen; dann bleibt der Track ohne Waveform.
    const analysis = await decodeAudio(buffer).catch(() => null);

    if (!row.uploaded) {
      patch(slug, { status: "laedt", touched: true });
      try {
        await upload(audioPathFor(slug, format), file, {
          access: "private",
          handleUploadUrl: "/api/ids/upload",
          contentType: AUDIO_TYPES[format],
          headers,
          multipart: file.size > 8 * 1024 * 1024,
          onUploadProgress: ({ percentage }) => patch(slug, { progress: Math.round(percentage) }),
        });
      } catch (error) {
        console.error(error);
        // Die Blob-Bibliothek nennt keinen Status, darum beim eigenen Server nachfragen.
        await ownerFetch("/api/ids/tracks", secret).catch((check) => {
          if (errorKind(check) === "passwort" || errorKind(check) === "netz") throw check;
        });
        throw new ApiError(!navigator.onLine || error instanceof TypeError ? "netz" : "speicher");
      }
      patch(slug, { uploaded: true });
    }

    patch(slug, { status: "speichern", progress: 100 });
    try {
      await ownerFetch("/api/ids/upload", secret, "PUT", {
        slug,
        format,
        title: row.title.trim() || baseName(file.name) || slug,
        notes: row.notes,
        download: row.download,
        listed: row.listed,
        duration: analysis?.duration,
        waveform: analysis?.waveform,
      });
    } catch (error) {
      // Audio fehlt doch: beim nächsten Versuch neu hochladen.
      if (errorKind(error) === "konflikt") patch(slug, { uploaded: false });
      throw error;
    }
  }

  /** Setzt alle noch wartenden Zeilen nach einem Abbruch zurück. */
  const release = () => commit((all) => all.map((r) => (r.status === "wartet" ? { ...r, status: "bereit" } : r)));

  async function run() {
    if (runningRef.current) return;
    runningRef.current = true;
    setRunning(true);
    // Direkt am Fenster, damit die Warnung auch nach einem Seitenwechsel innerhalb der App gilt.
    window.addEventListener("beforeunload", warnBeforeLeave);
    let saved = false;
    try {
      let row: Row | undefined;
      while ((row = rowsRef.current.find((r) => r.status === "wartet"))) {
        const { slug, title } = row;
        setAnnouncement(`${t.laeuft} ${title}`);
        try {
          // Der Stand der Zeile beim Start zählt; während des Uploads ist sie gesperrt.
          await uploadRow(row, passwordRef.current);
          patch(slug, { status: "fertig", error: undefined });
          setAnnouncement(`${t.fertig}: ${title}`);
          saved = true;
        } catch (error) {
          console.error(error);
          patch(slug, { status: "fehler", error: message(error) });
          setAnnouncement(`${title}: ${message(error)}`);
          if (errorKind(error) === "passwort") {
            release();
            break;
          }
        }
      }
    } finally {
      window.removeEventListener("beforeunload", warnBeforeLeave);
      runningRef.current = false;
      setRunning(false);
      if (saved) changedRef.current();
    }
  }

  function start(only?: string) {
    if (!requirePassword()) return;
    commit((all) =>
      all.map((r) =>
        (!only || r.slug === only) && (r.status === "bereit" || r.status === "fehler")
          ? { ...r, status: "wartet", error: undefined }
          : r,
      ),
    );
    run();
  }

  /** Zeile entfernen; Reste eines abgebrochenen Uploads vorher aus dem Speicher löschen. */
  async function remove(row: Row) {
    const drop = () => commit((all) => all.filter((r) => r.slug !== row.slug));
    if (!row.touched || row.status === "fertig") return drop();
    const secret = requirePassword();
    if (!secret) return;
    patch(row.slug, { status: "raeumtAuf" });
    try {
      await ownerFetch(`/api/ids/tracks/${row.slug}?verwaist=1`, secret, "DELETE");
      drop();
    } catch (error) {
      const kind = errorKind(error);
      if (kind === "fehlt") return drop(); // es war nichts angekommen
      if (kind === "konflikt") {
        // Das Speichern hatte doch geklappt, nur die Antwort ging verloren.
        patch(row.slug, { status: "fertig", error: undefined });
        changedRef.current();
        return;
      }
      const reason = kind === "passwort" ? texte.verwaltung.fehler.passwort : kind === "netz" ? t.fehler.netz : "";
      patch(row.slug, { status: "fehler", error: `${t.fehler.aufraeumen} ${reason}`.trim() });
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    addFiles(e.dataTransfer.files);
  }

  const startable = rows.filter((r) => r.status === "bereit" || r.status === "fehler").length;

  return (
    <section aria-labelledby="upload-heading" className="player p-5 sm:p-7">
      <h2 id="upload-heading" className="text-2xl">{t.titel}</h2>

      <div
        onDragOver={(e) => {
          if (!e.dataTransfer.types.includes("Files")) return;
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
        }}
        onDrop={onDrop}
        className={`mt-5 rounded-lg border-2 border-dashed p-4 ${dragging ? "border-accent-2" : "border-line-strong"}`}
      >
        <label className="block">
          <span className="label">{t.dateien}</span>
          <input
            type="file"
            multiple
            accept={ACCEPT}
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = "";
            }}
            className="file-input block w-full text-sm text-muted"
          />
        </label>
        <p className="mt-2 text-sm text-muted">{t.ziehen}</p>
      </div>

      <fieldset className="mt-4">
        <legend className="label">{t.fuerAlle}</legend>
        <div className="flex flex-wrap gap-x-6">
          <Check label={t.download} checked={defaults.download} onChange={(download) => setForAll({ download })} />
          <Check label={t.sichtbar} checked={defaults.listed} onChange={(listed) => setForAll({ listed })} />
        </div>
        <p className="text-sm text-muted">{t.sichtbarHinweis}</p>
      </fieldset>

      {rows.length ? (
        <ol className="mt-5 space-y-4">
          {rows.map((row) => {
            const busy = BUSY.includes(row.status);
            const editable = row.status === "bereit" || row.status === "wartet" || row.status === "fehler";
            const name = row.title.trim() || row.file.name;
            return (
              <li key={row.slug} className="panel p-4">
                <p className="break-all font-mono text-xs text-muted">
                  {row.file.name} · {(row.file.size / 1024 / 1024).toLocaleString("de-DE", { maximumFractionDigits: 1 })} MB
                </p>

                {editable || busy ? (
                  <fieldset disabled={!editable} className="mt-3 min-w-0 space-y-3 disabled:opacity-70">
                    <legend className="sr-only">{name}</legend>
                    <label className="block">
                      <span className="label">{t.titelFeld}</span>
                      <input value={row.title} maxLength={TITLE_MAX} onChange={(e) => patch(row.slug, { title: e.target.value })} className="field" />
                    </label>
                    <label className="block">
                      <span className="label">{t.notiz}</span>
                      <textarea value={row.notes} rows={2} maxLength={NOTES_MAX} onChange={(e) => patch(row.slug, { notes: e.target.value })} className="field" />
                    </label>
                    <div className="flex flex-wrap gap-x-6">
                      <Check label={t.download} checked={row.download} onChange={(download) => patch(row.slug, { download })} />
                      <Check label={t.sichtbar} checked={row.listed} onChange={(listed) => patch(row.slug, { listed })} />
                    </div>
                  </fieldset>
                ) : row.status === "fertig" ? (
                  <p className="mt-2 break-words font-semibold">{name}</p>
                ) : null}

                {row.status === "laedt" ? (
                  <progress max={100} value={row.progress} aria-label={`${t.fortschritt}: ${name}`} className="mt-3 w-full" />
                ) : null}

                {row.error ? (
                  <p className="mt-2 text-danger">{row.error}</p>
                ) : row.status !== "fehler" && row.status !== "ungueltig" ? (
                  <p className={`mt-2 text-sm font-semibold ${row.status === "fertig" ? "text-accent-2" : "text-muted"}`}>
                    {row.status === "laedt" ? `${t.laeuft} ${row.progress} %` : t[row.status]}
                  </p>
                ) : null}

                {!busy ? (
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    {row.status === "fertig" ? <ShareButton path={`/stash/wip/${row.slug}`} title={name} /> : null}
                    {row.status === "fehler" ? (
                      <button type="button" className="btn btn-sm btn-lime" aria-label={`${t.erneut}: ${name}`} onClick={() => start(row.slug)}>
                        {t.erneut}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      aria-label={`${row.status === "fertig" ? t.ausListe : t.entfernen}: ${name}`}
                      onClick={() => remove(row)}
                    >
                      {row.status === "fertig" ? t.ausListe : t.entfernen}
                    </button>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
      ) : null}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-lime" disabled={!startable} onClick={() => start()}>
          {running && !startable ? t.laeuft : startable > 1 ? `${t.starten} (${startable})` : t.starten}
        </button>
        {rows.some((r) => r.status === "fertig") ? (
          <Link href="/stash" className="btn btn-ghost btn-sm">{t.zurPlaylist}</Link>
        ) : null}
      </div>
      {running ? <p className="mt-3 text-sm text-muted">{t.verlassen}</p> : null}
      <p role="status" className="sr-only">{announcement}</p>
    </section>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex min-h-11 items-center gap-3">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-5" />
      {label}
    </label>
  );
}
