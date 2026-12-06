"use client";

import { useState, type FormEvent } from "react";
import { texte } from "@/content/texte";
import { errorKind, ownerFetch } from "@/lib/owner-api";
import { NOW_BPM_MAX, NOW_BPM_MIN, NOW_TEXT_MAX, vorZeit, type Now } from "@/lib/now-input";
import type { OwnerTrack } from "@/lib/types";

const t = texte.verwaltung;

interface Props {
  now: Now | null;
  tracks: OwnerTrack[] | null;
  requirePassword: () => string | null;
  onSaved: (now: Now) => void;
}

/** Besitzer pflegt hier die Karte „Gerade dran“ der Startseite. */
export function NowEditor({ now, tracks, requirePassword, onSaved }: Props) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const secret = requirePassword();
    if (!secret) return;
    const data = new FormData(e.currentTarget);
    const bpm = String(data.get("bpm")).trim();
    const slug = String(data.get("slug"));
    setBusy(true);
    setMessage(null);
    try {
      const res = await ownerFetch("/api/ids/now", secret, "PUT", {
        text: String(data.get("text")),
        ...(bpm ? { bpm: Number(bpm) } : {}),
        ...(slug ? { slug } : {}),
        hidden: data.get("hidden") === "on",
      });
      const body = (await res.json()) as { now: Now };
      onSaved(body.now);
      setMessage({ text: t.jetztGespeichert, error: false });
    } catch (err) {
      const kind = errorKind(err);
      setMessage({ text: kind === "konflikt" ? t.fehler.speicher : t.fehler[kind], error: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="now-heading" className="player p-5 sm:p-7">
      <h2 id="now-heading" className="text-2xl">{t.jetztTitel}</h2>
      <p className="mt-2 text-sm text-muted">
        {t.jetztHinweis}
        {now ? ` (${vorZeit(now.updatedAt)})` : ""}
      </p>
      {/* key: nach dem Neuladen der Liste die gespeicherten Werte zeigen */}
      <form key={`${now?.updatedAt ?? "leer"}-${tracks?.length ?? 0}`} onSubmit={save} className="mt-4 space-y-3">
        <label className="block">
          <span className="label">{t.jetztText}</span>
          <input name="text" defaultValue={now?.text ?? ""} maxLength={NOW_TEXT_MAX} required className="field" />
        </label>
        <div className="flex flex-wrap gap-3">
          <label className="block basis-32">
            <span className="label">{t.jetztBpm}</span>
            <input name="bpm" type="number" inputMode="numeric" min={NOW_BPM_MIN} max={NOW_BPM_MAX} step={1} defaultValue={now?.bpm ?? ""} className="field" />
          </label>
          <label className="block min-w-0 flex-1 basis-56">
            <span className="label">{t.jetztTrack}</span>
            <select name="slug" defaultValue={now?.slug ?? ""} className="field">
              <option value="">{t.jetztKein}</option>
              {tracks?.map((track) => (
                <option key={track.slug} value={track.slug}>
                  {track.title}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="flex min-h-11 items-center gap-3">
          <input name="hidden" type="checkbox" defaultChecked={now?.hidden ?? false} className="size-5" />
          {t.jetztAusblenden}
        </label>
        <button type="submit" disabled={busy} className="btn btn-sm btn-lime">{t.jetztSpeichern}</button>
        <p role={message?.error ? "alert" : "status"} className={message?.error ? "text-danger" : "text-sm text-muted"}>
          {message?.text}
        </p>
      </form>
    </section>
  );
}
