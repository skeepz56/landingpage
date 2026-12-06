"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { CopyLinkButton } from "@/components/share-button";
import { StatLine } from "@/components/track-links";
import { texte } from "@/content/texte";
import { SESSION, errorKind, ownerFetch } from "@/lib/owner-api";
import { TAPE_GREETING_MAX, TAPE_TITLE_MAX, type Tape, type TapeStatus } from "@/lib/tape-model";
import type { OwnerStats, OwnerTrack } from "@/lib/types";

const t = texte.verwaltung;
const tt = texte.tape.verwaltung;

type OwnerTape = Tape & { status: TapeStatus };

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("de-DE", { day: "2-digit", month: "short", year: "numeric", timeZone: "Europe/Berlin" });

/** yyyy-mm-dd in Ortszeit für das Datumsfeld. */
const dateInput = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("sv-SE") : "");

function message(error: unknown): string {
  const kind = errorKind(error);
  return kind === "angaben" ? tt.fehler : kind === "passwort" ? t.fehler.passwort : kind === "netz" ? t.fehler.netz : kind === "fehlt" ? t.fehler.fehlt : t.fehler.speicher;
}

/** Tapes (Mappen für eine Person) anlegen, ordnen, ablaufen lassen und löschen. */
export function TapesManager({
  tracks,
  stats,
  requirePassword,
}: {
  tracks: OwnerTrack[];
  stats: OwnerStats | null;
  requirePassword: () => string | null;
}) {
  const [tapes, setTapes] = useState<OwnerTape[] | null>(null);
  /** "neu", die Kennung eines bearbeiteten Tapes oder nichts */
  const [editing, setEditing] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    // Der Bereich erscheint erst nach dem Login: die Anmeldung steckt im Cookie.
    let cancelled = false;
    ownerFetch("/api/ids/tapes", SESSION)
      .then(async (res) => {
        if (!cancelled) setTapes(((await res.json()) as { tapes: OwnerTape[] }).tapes);
      })
      .catch((err) => !cancelled && setError(message(err)));
    return () => {
      cancelled = true;
    };
  }, []);

  async function remove(tape: OwnerTape) {
    const secret = requirePassword();
    if (!secret) return;
    setBusy(true);
    setError(null);
    try {
      await ownerFetch(`/api/ids/tapes/${tape.id}`, secret, "DELETE").catch((err) => {
        if (errorKind(err) !== "fehlt") throw err;
      });
      setTapes((all) => all?.filter((x) => x.id !== tape.id) ?? all);
      setConfirm(null);
      setAnnouncement(`${tt.geloescht}: ${tape.title}`);
      headingRef.current?.focus();
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="tapes-heading" className="player p-5 sm:p-7">
      <h2 id="tapes-heading" ref={headingRef} tabIndex={-1} className="text-2xl">
        {tt.titel}
        {tapes ? ` (${tapes.length})` : ""}
      </h2>
      <p className="mt-2 text-sm text-muted">{tt.hinweis}</p>

      {tapes && !tapes.length ? <p className="mt-3 text-muted">{tt.keine}</p> : null}
      <ul className="mt-4 space-y-3">
        {tapes?.map((tape) =>
          editing === tape.id ? (
            <li key={tape.id} className="panel p-4">
              <TapeForm
                tape={tape}
                tracks={tracks}
                requirePassword={requirePassword}
                onDone={(next) => {
                  if (next) {
                    setTapes((all) => all?.map((x) => (x.id === next.id ? next : x)) ?? all);
                    setAnnouncement(`${tt.gespeichert}: ${next.title}`);
                  }
                  setEditing(null);
                }}
              />
            </li>
          ) : (
            <li key={tape.id} className="panel p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <h3 className="break-words text-lg">{tape.title}</h3>
                  <p className="mt-1 text-sm">
                    <span className={tape.status === "aktiv" ? "text-accent-2" : "text-danger"}>{t.status[tape.status]}</span>
                    <span className="text-muted">
                      {" · "}
                      {tape.expiresAt ? `${t.ablaeuft} ${formatDate(tape.expiresAt)}` : t.nieAb} · {tape.slugs.length} {tt.anzahl}
                    </span>
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    <StatLine stats={stats} stat={stats?.tapes?.[tape.id]} />
                  </p>
                </div>
                <CopyLinkButton path={`/t/${tape.id}`} title={tape.title} />
              </div>
              {confirm === tape.id ? (
                <div role="group" aria-labelledby={`tape-del-${tape.id}`} className="mt-2 rounded-lg border border-danger p-3">
                  <p id={`tape-del-${tape.id}`} className="break-words font-semibold">„{tape.title}“ {tt.loeschenFrage}</p>
                  <p className="mt-1 text-sm text-muted">{tt.loeschenFolge}</p>
                  <div className="mt-3 flex flex-wrap gap-3">
                    <button type="button" autoFocus disabled={busy} className="btn btn-sm btn-ghost" onClick={() => setConfirm(null)}>{tt.abbrechen}</button>
                    <button type="button" disabled={busy} className="btn btn-sm bg-danger text-accent-ink" onClick={() => remove(tape)}>{tt.loeschenJa}</button>
                  </div>
                </div>
              ) : (
                <div className="mt-2 flex flex-wrap gap-3">
                  <button type="button" className="btn btn-sm btn-ghost" aria-label={`${tt.bearbeiten}: ${tape.title}`} onClick={() => setEditing(tape.id)}>
                    {t.bearbeiten}
                  </button>
                  <button type="button" className="btn btn-sm btn-ghost" aria-label={`${tt.loeschen}: ${tape.title}`} onClick={() => setConfirm(tape.id)}>
                    {tt.loeschen}
                  </button>
                </div>
              )}
            </li>
          ),
        )}
      </ul>

      {editing === "neu" ? (
        <div className="panel mt-4 p-4">
          <TapeForm
            tracks={tracks}
            requirePassword={requirePassword}
            onDone={(created) => {
              if (created) {
                setTapes((all) => [created, ...(all ?? [])]);
                setAnnouncement(`${tt.angelegt}: ${created.title}`);
              }
              setEditing(null);
            }}
          />
        </div>
      ) : (
        <button type="button" className="btn btn-sm btn-lime mt-4" disabled={!tapes} onClick={() => setEditing("neu")}>
          {tt.neu}
        </button>
      )}
      {error ? <p role="alert" className="mt-3 text-danger">{error}</p> : null}
      <p role="status" className="sr-only">{announcement}</p>
    </section>
  );
}

/** Formular zum Anlegen oder Bearbeiten; die Reihenfolge wird mit Hoch/Runter-Knöpfen gesetzt. */
function TapeForm({
  tape,
  tracks,
  requirePassword,
  onDone,
}: {
  tape?: OwnerTape;
  tracks: OwnerTrack[];
  requirePassword: () => string | null;
  onDone: (saved: OwnerTape | null) => void;
}) {
  const [slugs, setSlugs] = useState<string[]>(tape?.slugs ?? []);
  const [pick, setPick] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [moved, setMoved] = useState("");
  const titles = new Map(tracks.map((x) => [x.slug, x.title]));
  const available = tracks.filter((x) => !slugs.includes(x.slug));

  function move(i: number, delta: number) {
    const j = i + delta;
    if (j < 0 || j >= slugs.length) return;
    const next = [...slugs];
    [next[i], next[j]] = [next[j], next[i]];
    setSlugs(next);
    setMoved(`${titles.get(slugs[i]) ?? ""} ${tt.verschoben} ${j + 1}`);
  }

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const secret = requirePassword();
    if (!secret) return;
    const data = new FormData(e.currentTarget);
    const date = String(data.get("expiresAt"));
    setBusy(true);
    setError(null);
    try {
      const res = await ownerFetch(tape ? `/api/ids/tapes/${tape.id}` : "/api/ids/tapes", secret, tape ? "PATCH" : "POST", {
        title: String(data.get("title")).trim(),
        greeting: String(data.get("greeting")).trim(),
        slugs,
        // Bis Ende des gewählten Tages (Ortszeit des Browsers).
        expiresAt: date ? new Date(`${date}T23:59:59`).toISOString() : null,
      });
      onDone(((await res.json()) as { tape: OwnerTape }).tape);
    } catch (err) {
      setError(message(err));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-3" onKeyDown={(e) => e.key === "Escape" && !busy && onDone(null)}>
      <h3 className="text-lg">{tape ? tt.bearbeiten : tt.neu}</h3>
      <label className="block">
        <span className="label">{tt.titelFeld}</span>
        <input name="title" defaultValue={tape?.title} maxLength={TAPE_TITLE_MAX} required autoFocus className="field" />
      </label>
      <label className="block">
        <span className="label">{tt.gruss}</span>
        <textarea name="greeting" defaultValue={tape?.greeting} rows={3} maxLength={TAPE_GREETING_MAX} className="field" />
      </label>
      <label className="block">
        <span className="label">{tt.ablauf}</span>
        <input name="expiresAt" type="date" defaultValue={dateInput(tape?.expiresAt ?? null)} className="field" />
      </label>

      <fieldset className="min-w-0">
        <legend className="label">{tt.tracks}</legend>
        {slugs.length ? (
          <ol className="space-y-2">
            {slugs.map((slug, i) => (
              <li key={slug} className="flex flex-wrap items-center gap-2 rounded-lg border border-line p-2">
                <span className="w-7 shrink-0 text-center font-mono text-sm text-muted">{i + 1}</span>
                <span className="min-w-0 flex-1 basis-40 break-words">{titles.get(slug) ?? slug}</span>
                <button type="button" className="btn btn-sm btn-ghost" disabled={i === 0} aria-label={`${tt.hoch}: ${titles.get(slug) ?? ""}`} onClick={() => move(i, -1)}>
                  ↑
                </button>
                <button type="button" className="btn btn-sm btn-ghost" disabled={i === slugs.length - 1} aria-label={`${tt.runter}: ${titles.get(slug) ?? ""}`} onClick={() => move(i, 1)}>
                  ↓
                </button>
                <button type="button" className="btn btn-sm btn-ghost" aria-label={`${tt.entfernen}: ${titles.get(slug) ?? ""}`} onClick={() => setSlugs((all) => all.filter((x) => x !== slug))}>
                  {tt.entfernen}
                </button>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-muted">{tt.keineTracks}</p>
        )}
        <div className="mt-3 flex flex-wrap gap-3">
          <label className="block min-w-0 flex-1 basis-56">
            <span className="sr-only">{tt.hinzufuegenWahl}</span>
            <select value={pick} onChange={(e) => setPick(e.target.value)} className="field">
              <option value="">{tt.hinzufuegenWahl}</option>
              {available.map((x) => (
                <option key={x.slug} value={x.slug}>
                  {x.title}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            disabled={!pick}
            onClick={() => {
              setSlugs((all) => [...all, pick]);
              setPick("");
            }}
          >
            {tt.hinzufuegen}
          </button>
        </div>
        <p role="status" className="sr-only">{moved}</p>
      </fieldset>

      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy || !slugs.length} className="btn btn-sm btn-lime">
          {tape ? tt.speichern : tt.anlegen}
        </button>
        <button type="button" disabled={busy} className="btn btn-sm btn-ghost" onClick={() => onDone(null)}>
          {tt.abbrechen}
        </button>
      </div>
      {error ? <p role="alert" className="text-danger">{error}</p> : null}
    </form>
  );
}
