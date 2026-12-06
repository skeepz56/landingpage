"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { BulkUpload } from "@/components/bulk-upload";
import { NowEditor } from "@/components/now-editor";
import { OwnerDashboard } from "@/components/owner-dashboard";
import { UpcomingEditor } from "@/components/upcoming-editor";
import { TapesManager } from "@/components/tapes-manager";
import { TrackManager } from "@/components/track-manager";
import { texte } from "@/content/texte";
import { SESSION, errorKind, ownerFetch } from "@/lib/owner-api";
import type { Now } from "@/lib/now-input";
import type { Upcoming } from "@/lib/upcoming";
import type { OwnerStats, OwnerTrack } from "@/lib/types";

const t = texte.verwaltung;

/** Ein Login für Upload und Verwaltung: Passwort einmal eingeben, danach trägt ein HttpOnly-Cookie (12 h) die Anmeldung. */
export function OwnerArea() {
  /** Nur das Eingabefeld; nach dem Login wird es geleert und nirgends gespeichert. */
  const [password, setPassword] = useState("");
  const [authed, setAuthed] = useState(false);
  const [tracks, setTracks] = useState<OwnerTrack[] | null>(null);
  const [stats, setStats] = useState<OwnerStats | null>(null);
  const [now, setNow] = useState<Now | null>(null);
  const [upcoming, setUpcoming] = useState<Upcoming | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  /** Nur die Antwort der letzten Anfrage zählt. */
  const request = useRef(0);

  async function load(secret: string) {
    const id = ++request.current;
    setLoading(true);
    setError(null);
    try {
      const res = await ownerFetch("/api/ids/tracks", secret);
      const body = (await res.json()) as { tracks: OwnerTrack[] };
      if (id === request.current) setTracks(body.tracks);
      // Zahlen sind Beiwerk: schlägt das fehl, bleibt die Liste benutzbar.
      const statsRes = await ownerFetch("/api/ids/stats", secret).catch(() => null);
      const next = statsRes ? ((await statsRes.json().catch(() => null)) as OwnerStats | null) : null;
      if (id === request.current) setStats(next);
      const nowRes = await ownerFetch("/api/ids/now", secret).catch(() => null);
      const nowBody = nowRes ? ((await nowRes.json().catch(() => null)) as { now: Now | null } | null) : null;
      if (id === request.current) setNow(nowBody?.now ?? null);
      const upRes = await ownerFetch("/api/ids/upcoming", secret).catch(() => null);
      const upBody = upRes ? ((await upRes.json().catch(() => null)) as { upcoming: Upcoming | null } | null) : null;
      if (id === request.current) setUpcoming(upBody?.upcoming ?? null);
    } catch (err) {
      if (id !== request.current) return;
      const kind = errorKind(err);
      if (kind === "passwort") {
        setTracks(null);
        setAuthed(false);
      }
      setError(kind === "passwort" ? t.fehler.passwort : kind === "netz" ? t.fehler.netz : t.fehler.speicher);
    } finally {
      if (id === request.current) setLoading(false);
    }
  }

  function requirePassword(): string | null {
    if (authed) return SESSION;
    setError(texte.upload.passwortFehlt);
    passwordRef.current?.focus();
    return null;
  }

  // Noch gültige Anmeldung (Cookie) wiederverwenden.
  useEffect(() => {
    let cancelled = false;
    fetch("/api/ids/session", { cache: "no-store" })
      .then((res) => {
        if (!res.ok || cancelled) return;
        setAuthed(true);
        void load(SESSION);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (authed) return void load(SESSION);
    if (!password) {
      setError(texte.upload.passwortFehlt);
      passwordRef.current?.focus();
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/ids/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
        cache: "no-store",
      });
      if (!res.ok) throw new Error(String(res.status));
    } catch (err) {
      setLoading(false);
      setError(err instanceof Error && err.message === "401" ? t.fehler.passwort : t.fehler.netz);
      return;
    }
    setPassword("");
    setAuthed(true);
    await load(SESSION);
  }

  async function logout() {
    await fetch("/api/ids/logout", { method: "POST" }).catch(() => {});
    request.current++;
    setAuthed(false);
    setTracks(null);
    setStats(null);
    setNow(null);
    setUpcoming(null);
    setError(null);
  }

  return (
    <div className="space-y-8">
      <form onSubmit={onSubmit} className="player p-5 sm:p-7" noValidate>
        {authed ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="min-w-0 flex-1 basis-56 font-semibold">{t.angemeldet}</p>
            <button type="submit" disabled={loading} className="btn btn-ghost">
              {loading ? t.laedt : tracks ? t.neuLaden : t.laden}
            </button>
            <button type="button" className="btn btn-ghost" onClick={logout}>
              {t.abmelden}
            </button>
          </div>
        ) : (
          <>
            <label className="label" htmlFor="owner-password">{texte.upload.passwort}</label>
            <div className="flex flex-wrap gap-3">
              <input
                ref={passwordRef}
                id="owner-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="field min-w-0 flex-1 basis-56"
              />
              <button type="submit" disabled={loading} className="btn btn-ghost">
                {loading ? t.laedt : t.anmelden}
              </button>
            </div>
          </>
        )}
        {error ? <p role="alert" className="mt-3 text-danger">{error}</p> : null}
      </form>

      <p>
        <Link href="/stash/upload/beats" className="inline-flex min-h-11 items-center text-accent-3 underline">
          {texte.beatMeta.link}
        </Link>
      </p>

      {tracks ? <OwnerDashboard tracks={tracks} stats={stats} requirePassword={requirePassword} /> : null}

      {tracks ? <NowEditor now={now} tracks={tracks} requirePassword={requirePassword} onSaved={setNow} /> : null}

      {tracks ? <UpcomingEditor upcoming={upcoming} tracks={tracks} requirePassword={requirePassword} onSaved={setUpcoming} /> : null}

      <BulkUpload
        password={authed ? SESSION : ""}
        requirePassword={requirePassword}
        onChanged={() => {
          // Liste nur auffrischen, wenn sie schon sichtbar ist.
          if (tracks) load(SESSION);
        }}
      />

      {tracks ? <TapesManager tracks={tracks} stats={stats} requirePassword={requirePassword} /> : null}

      <TrackManager tracks={tracks} setTracks={setTracks} stats={stats} requirePassword={requirePassword} />
    </div>
  );
}
