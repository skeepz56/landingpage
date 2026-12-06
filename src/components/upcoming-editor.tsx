"use client";

import { useState, type FormEvent } from "react";
import { texte } from "@/content/texte";
import { errorKind, ownerFetch } from "@/lib/owner-api";
import { UPCOMING_MAX, UPCOMING_NAME_MAX, toLocalInput, type Upcoming } from "@/lib/upcoming";
import type { OwnerTrack } from "@/lib/types";

const t = texte.demnaechst.editor;
const tv = texte.verwaltung;

interface Row {
  id: string;
  name: string;
  local: string;
  slug: string;
}

const newId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `u${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`);

interface Props {
  upcoming: Upcoming | null;
  tracks: OwnerTrack[] | null;
  requirePassword: () => string | null;
  onSaved: (value: Upcoming) => void;
}

/** Besitzer pflegt hier die angekündigten Releases (Karte „Demnächst“ der Startseite). */
export function UpcomingEditor({ upcoming, tracks, requirePassword, onSaved }: Props) {
  // key: nach dem Laden oder Speichern die gespeicherten Werte zeigen
  return <Form key={upcoming?.updatedAt ?? "leer"} upcoming={upcoming} tracks={tracks} requirePassword={requirePassword} onSaved={onSaved} />;
}

function Form({ upcoming, tracks, requirePassword, onSaved }: Props) {
  const [rows, setRows] = useState<Row[]>(() => (upcoming?.items ?? []).map((i) => ({ id: i.id, name: i.name, local: toLocalInput(i.date), slug: i.slug ?? "" })));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  const patch = (id: string, change: Partial<Row>) => setRows((all) => all.map((r) => (r.id === id ? { ...r, ...change } : r)));

  async function save(e: FormEvent) {
    e.preventDefault();
    const secret = requirePassword();
    if (!secret) return;
    const items = rows.map((r) => ({ id: r.id, name: r.name.trim(), date: r.local ? new Date(r.local).toISOString() : "", ...(r.slug ? { slug: r.slug } : {}) }));
    if (items.some((i) => !i.name || !i.date || Number.isNaN(Date.parse(i.date)))) return setMessage({ text: t.fehlerAngaben, error: true });
    setBusy(true);
    setMessage(null);
    try {
      const res = await ownerFetch("/api/ids/upcoming", secret, "PUT", { items });
      onSaved(((await res.json()) as { upcoming: Upcoming }).upcoming);
      setMessage({ text: t.gespeichert, error: false });
    } catch (err) {
      const kind = errorKind(err);
      setMessage({ text: kind === "angaben" ? t.fehlerAngaben : tv.fehler[kind === "konflikt" ? "speicher" : kind], error: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="upcoming-heading" className="player p-5 sm:p-7">
      <h2 id="upcoming-heading" className="text-2xl">{t.titel}</h2>
      <p className="mt-2 text-sm text-muted">{t.hinweis}</p>
      <form onSubmit={save} className="mt-4 space-y-4">
        {rows.length ? null : <p className="text-muted">{t.leer}</p>}
        {rows.map((row, i) => (
          <fieldset key={row.id} className="space-y-2 border-t border-line pt-3">
            <legend className="sr-only">{t.eintrag} {i + 1}</legend>
            <div className="flex flex-wrap gap-3">
              <label className="block min-w-0 flex-1 basis-48">
                <span className="label">{t.name}</span>
                <input value={row.name} onChange={(e) => patch(row.id, { name: e.target.value })} maxLength={UPCOMING_NAME_MAX} required className="field" />
              </label>
              <label className="block basis-52">
                <span className="label">{t.datum}</span>
                <input type="datetime-local" value={row.local} onChange={(e) => patch(row.id, { local: e.target.value })} required className="field" />
              </label>
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <label className="block min-w-0 flex-1 basis-56">
                <span className="label">{t.track}</span>
                <select value={row.slug} onChange={(e) => patch(row.id, { slug: e.target.value })} className="field">
                  <option value="">{t.kein}</option>
                  {tracks?.map((track) => (
                    <option key={track.slug} value={track.slug}>
                      {track.title}
                    </option>
                  ))}
                </select>
              </label>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setRows((all) => all.filter((r) => r.id !== row.id))}>
                {t.entfernen}
                <span className="sr-only">: {row.name || `${t.eintrag} ${i + 1}`}</span>
              </button>
            </div>
          </fieldset>
        ))}
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="btn btn-ghost btn-sm" disabled={rows.length >= UPCOMING_MAX} onClick={() => setRows((all) => [...all, { id: newId(), name: "", local: "", slug: "" }])}>
            {t.hinzufuegen}
          </button>
          <button type="submit" disabled={busy} className="btn btn-sm btn-lime">{t.speichern}</button>
          {rows.length >= UPCOMING_MAX ? <span className="text-sm text-muted">{t.zuViele}</span> : null}
        </div>
        <p role={message?.error ? "alert" : "status"} className={message?.error ? "text-danger" : "text-sm text-muted"}>
          {message?.text}
        </p>
      </form>
    </section>
  );
}
