"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { texte } from "@/content/texte";
import { errorKind, ownerFetch } from "@/lib/owner-api";
import { BPM_MAX, BPM_MIN, COLLABS_MAX, COLLAB_NAME_MAX, KEYS, MOODS, MOODS_MAX, SERIES_MAX, URL_MAX, type BeatMetaEntry, type BeatMetaMap } from "@/lib/beat-meta";

const t = texte.beatMeta;
const tv = texte.verwaltung;

export interface EditorBeat {
  id: string;
  name: string;
  title: string;
  date: string;
}

/** Eintrag aus dem Formular; leere Felder fehlen. */
function readForm(data: FormData): BeatMetaEntry | "bpm" {
  const entry: BeatMetaEntry = {};
  const bpm = String(data.get("bpm") ?? "").trim();
  if (bpm) {
    const n = Number(bpm);
    if (!Number.isFinite(n)) return "bpm";
    entry.bpm = n;
  }
  const key = String(data.get("key") ?? "");
  if (key) entry.key = key;
  const moods = data.getAll("moods").map(String);
  if (moods.length) entry.moods = moods;
  const series = String(data.get("series") ?? "").trim();
  if (series) entry.series = series;
  const collaborators: { name: string; url?: string }[] = [];
  for (let i = 0; i < COLLABS_MAX; i++) {
    const name = String(data.get(`collab-name-${i}`) ?? "").trim();
    const url = String(data.get(`collab-url-${i}`) ?? "").trim();
    // Link ohne Namen bleibt drin, damit der Server ihn als ungültig meldet.
    if (name || url) collaborators.push({ name, ...(url ? { url } : {}) });
  }
  if (collaborators.length) entry.collaborators = collaborators;
  return entry;
}

const summary = (entry?: BeatMetaEntry) =>
  entry ? [entry.bpm && `${entry.bpm} BPM`, entry.key, entry.moods?.join(", "), entry.series].filter(Boolean).join(" · ") : "";

function BeatRow({ beat, entry, requirePassword, onSaved }: { beat: EditorBeat; entry?: BeatMetaEntry; requirePassword: () => string | null; onSaved: (meta: BeatMetaMap) => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [picked, setPicked] = useState(entry?.moods?.length ?? 0);
  const panel = `beat-form-${beat.id}`;

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const secret = requirePassword();
    if (!secret) return;
    const next = readForm(new FormData(e.currentTarget));
    if (next === "bpm") return setMessage({ text: t.fehlerAngaben, error: true });
    setBusy(true);
    setMessage(null);
    try {
      const res = await ownerFetch("/api/ids/beat-meta", secret, "PUT", { id: beat.id, entry: next });
      onSaved(((await res.json()) as { meta: BeatMetaMap }).meta);
      setMessage({ text: t.gespeichert, error: false });
    } catch (err) {
      const kind = errorKind(err);
      setMessage({ text: kind === "angaben" ? t.fehlerAngaben : tv.fehler[kind === "konflikt" ? "speicher" : kind], error: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="panel p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <div className="min-w-0">
          <p className="break-words font-display text-lg">{beat.name}</p>
          <p className="font-mono text-xs text-muted">{beat.date}</p>
          <p className="break-words text-sm text-muted">{summary(entry) || t.leer}</p>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" aria-expanded={open} aria-controls={panel} onClick={() => setOpen(!open)}>
          {open ? t.zuklappen : t.bearbeiten}
          <span className="sr-only">: {beat.name}</span>
        </button>
      </div>
      {open ? (
        // key: nach dem Speichern oder Neuladen die gespeicherten Werte zeigen
        <form id={panel} key={JSON.stringify(entry ?? {})} onSubmit={save} className="mt-4 space-y-4 border-t border-line pt-4">
          <div className="flex flex-wrap gap-3">
            <label className="block basis-36">
              <span className="label">{t.bpm}</span>
              <input name="bpm" type="number" inputMode="numeric" min={BPM_MIN} max={BPM_MAX} step={1} defaultValue={entry?.bpm ?? ""} className="field" />
            </label>
            <label className="block basis-36">
              <span className="label">{t.tonart}</span>
              <select name="key" defaultValue={entry?.key ?? ""} className="field">
                <option value="">{t.tonartKeine}</option>
                {KEYS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </label>
            <label className="block min-w-0 flex-1 basis-48">
              <span className="label">{t.serie}</span>
              <input name="series" maxLength={SERIES_MAX} defaultValue={entry?.series ?? ""} className="field" />
            </label>
          </div>
          <fieldset onChange={(e) => setPicked(e.currentTarget.querySelectorAll("input:checked").length)}>
            <legend className="label">{t.stimmungen}</legend>
            <div className="flex flex-wrap gap-x-4">
              {MOODS.map((mood) => (
                <label key={mood} className="flex min-h-11 items-center gap-2">
                  <input type="checkbox" name="moods" value={mood} defaultChecked={entry?.moods?.includes(mood)} className="size-5" />
                  {mood}
                </label>
              ))}
            </div>
            {picked > MOODS_MAX ? <p role="alert" className="text-danger">{t.fehlerZuViele}</p> : null}
          </fieldset>
          <fieldset>
            <legend className="label">{t.collabs}</legend>
            <div className="space-y-2">
              {Array.from({ length: COLLABS_MAX }, (_, i) => (
                <div key={i} className="flex flex-wrap gap-2">
                  <label className="block min-w-0 flex-1 basis-40">
                    <span className="sr-only">{t.collabName} {i + 1}</span>
                    <input name={`collab-name-${i}`} placeholder={t.collabName} maxLength={COLLAB_NAME_MAX} defaultValue={entry?.collaborators?.[i]?.name ?? ""} className="field" />
                  </label>
                  <label className="block min-w-0 flex-[2] basis-56">
                    <span className="sr-only">{t.collabUrl} {i + 1}</span>
                    <input name={`collab-url-${i}`} type="url" placeholder="https://" maxLength={URL_MAX} defaultValue={entry?.collaborators?.[i]?.url ?? ""} className="field" />
                  </label>
                </div>
              ))}
            </div>
          </fieldset>
          <button type="submit" disabled={busy} className="btn btn-sm btn-lime">{t.speichern}</button>
          <p role={message?.error ? "alert" : "status"} className={message?.error ? "text-danger" : "text-sm text-muted"}>
            {message?.text}
          </p>
        </form>
      ) : null}
    </li>
  );
}

/** Passwortfeld und durchsuchbare Beat-Liste; gespeichert wird je Beat einzeln. */
export function BeatMetaEditor({ beats }: { beats: EditorBeat[] }) {
  const [password, setPassword] = useState("");
  const [meta, setMeta] = useState<BeatMetaMap | null>(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  function requirePassword(): string | null {
    if (password) return password;
    setError(texte.upload.passwortFehlt);
    passwordRef.current?.focus();
    return null;
  }

  async function load(e: FormEvent) {
    e.preventDefault();
    const secret = requirePassword();
    if (!secret) return;
    setLoading(true);
    setError(null);
    try {
      const res = await ownerFetch("/api/ids/beat-meta", secret);
      setMeta(((await res.json()) as { meta: BeatMetaMap }).meta);
    } catch (err) {
      const kind = errorKind(err);
      if (kind === "passwort") setMeta(null);
      setError(kind === "passwort" ? tv.fehler.passwort : kind === "netz" ? tv.fehler.netz : tv.fehler.speicher);
    } finally {
      setLoading(false);
    }
  }

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = beats.filter((b) => words.every((w) => `${b.name} ${b.title}`.toLowerCase().includes(w)));

  return (
    <div className="space-y-6">
      <form onSubmit={load} className="player p-5 sm:p-7" noValidate>
        <label className="label" htmlFor="meta-password">{texte.upload.passwort}</label>
        <div className="flex flex-wrap gap-3">
          <input ref={passwordRef} id="meta-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="field min-w-0 flex-1 basis-56" />
          <button type="submit" disabled={loading} className="btn btn-ghost">
            {loading ? tv.laedt : meta ? t.neuLaden : t.laden}
          </button>
        </div>
        {error ? <p role="alert" className="mt-3 text-danger">{error}</p> : null}
      </form>
      <p>
        <Link href="/stash/upload" className="inline-flex min-h-11 items-center text-accent-3 underline">{t.zurueck}</Link>
      </p>
      {meta ? (
        <section aria-labelledby="meta-list">
          <h2 id="meta-list" className="text-2xl">{t.titel}</h2>
          <div className="mt-3">
            <label htmlFor="meta-suche" className="label">{t.suche}</label>
            <input id="meta-suche" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.suchePlatzhalter} className="field" />
          </div>
          <p className="mt-3 text-sm text-muted" aria-live="polite">{shown.length} {t.anzahl}</p>
          {shown.length ? (
            <ul className="mt-3 space-y-3">
              {shown.map((beat) => (
                <BeatRow key={beat.id} beat={beat} entry={meta[beat.id]} requirePassword={requirePassword} onSaved={setMeta} />
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-muted">{t.keine}</p>
          )}
        </section>
      ) : (
        <p className="text-muted">{t.hinweis}</p>
      )}
    </div>
  );
}
