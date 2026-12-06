"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { BulkUpload } from "@/components/bulk-upload";
import { NowEditor } from "@/components/now-editor";
import { UpcomingEditor } from "@/components/upcoming-editor";
import { TrackManager } from "@/components/track-manager";
import { texte } from "@/content/texte";
import { errorKind, ownerFetch } from "@/lib/owner-api";
import type { Now } from "@/lib/now-input";
import type { Upcoming } from "@/lib/upcoming";
import type { OwnerStats, OwnerTrack } from "@/lib/types";

const t = texte.verwaltung;

/** Ein Passwortfeld für Upload und Verwaltung. */
export function OwnerArea() {
  const [password, setPassword] = useState("");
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
      if (kind === "passwort") setTracks(null);
      setError(kind === "passwort" ? t.fehler.passwort : kind === "netz" ? t.fehler.netz : t.fehler.speicher);
    } finally {
      if (id === request.current) setLoading(false);
    }
  }

  function requirePassword(): string | null {
    if (password) return password;
    setError(texte.upload.passwortFehlt);
    passwordRef.current?.focus();
    return null;
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const secret = requirePassword();
    if (secret) load(secret);
  }

  return (
    <div className="space-y-8">
      <form onSubmit={onSubmit} className="player p-5 sm:p-7" noValidate>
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
            {loading ? t.laedt : tracks ? t.neuLaden : t.laden}
          </button>
        </div>
        {error ? <p role="alert" className="mt-3 text-danger">{error}</p> : null}
      </form>

      <p>
        <Link href="/stash/upload/beats" className="inline-flex min-h-11 items-center text-accent-3 underline">
          {texte.beatMeta.link}
        </Link>
      </p>

      {tracks ? <NowEditor now={now} tracks={tracks} requirePassword={requirePassword} onSaved={setNow} /> : null}

      {tracks ? <UpcomingEditor upcoming={upcoming} tracks={tracks} requirePassword={requirePassword} onSaved={setUpcoming} /> : null}

      <BulkUpload
        password={password}
        requirePassword={requirePassword}
        onChanged={() => {
          // Liste nur auffrischen, wenn sie schon sichtbar ist.
          if (tracks) load(password);
        }}
      />

      <TrackManager tracks={tracks} setTracks={setTracks} stats={stats} requirePassword={requirePassword} />
    </div>
  );
}
