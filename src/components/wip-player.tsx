"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Waveform, formatTime } from "@/components/waveform";
import { CopyLinkButton, ShareButton } from "@/components/share-button";
import Link from "next/link";
import { ArrowIcon, BackIcon, DownloadIcon, ForwardIcon, NextIcon, PauseIcon, PlayIcon, PrevIcon, VolumeIcon } from "@/components/icons";
import { AbCompare } from "@/components/ab-compare";
import { Spark } from "@/components/spark";
import { StatusLabel } from "@/components/status-label";
import { Equalizer } from "@/components/equalizer";
import { texte } from "@/content/texte";
import { ReactHint } from "@/components/now-playing";
import { audioDownloadUrl, fileUrl, playerTime, usePlayer, usePlayerTime } from "@/components/player-provider";
import { formatBytes } from "@/lib/wip-format";
import type { WipTrack } from "@/lib/types";

const SKIP = 10;
const NEW_DAYS = 14;

/** Jünger als 14 Tage: gilt als neu. */
const isNew = (iso: string) => Date.now() - new Date(iso).getTime() < NEW_DAYS * 24 * 3600 * 1000;

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("de-DE", { day: "2-digit", month: "short", year: "numeric", timeZone: "Europe/Berlin" });

/** Der Track mit den Angaben einer anderen Version (Format, Datum, Länge, Waveform, Audio-Adresse). */
function withVersion(track: WipTrack, n: number): WipTrack {
  const v = track.versions?.find((x) => x.n === n);
  return v ? { ...track, format: v.format, uploadedAt: v.uploadedAt, duration: v.duration, waveform: v.waveform, version: v.n, audioVersion: v.n } : track;
}

/** Verstrichene Zeit; nur diese Zeile rendert pro Frame. */
function Elapsed({ live }: { live: boolean }) {
  const time = usePlayerTime();
  return <span>{formatTime(live ? time : 0)}</span>;
}

/** 2px-Fortschritt am unteren Rand der laufenden Zeile; nur diese kleine Komponente rendert pro Frame. */
function RowProgress({ duration }: { duration: number }) {
  const time = usePlayerTime();
  const share = duration > 0 ? Math.min(1, time / duration) : 0;
  return <span aria-hidden="true" className="row-progress" style={{ clipPath: `inset(0 ${(1 - share) * 100}% 0 0)` }} />;
}

/** Ein Player mit großer Waveform; bei mehreren Tracks darunter die Playlist. */
export function WipPlayer({ tracks: given, solo }: { tracks: WipTrack[]; /** Einzelseite: Name steht darüber, alles größer. */ solo?: boolean }) {
  const player = usePlayer();
  /** Vom Hörer gewählte Version (nur Einzelseite); ohne Wahl läuft die aktuelle. */
  const [picked, setPicked] = useState<number>();
  /** A/B-Vergleich geöffnet (nur Einzelseite mit mindestens zwei Versionen). */
  const [abOpen, setAbOpen] = useState(false);
  const tracks = useMemo(
    () => (picked === undefined ? given : given.map((t) => withVersion(t, picked))),
    [given, picked],
  );
  const { cue, adopt, register, started } = player;
  const controlsRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState(tracks[0].slug);

  // Läuft ein Track dieser Seite, zeigt der Player ihn; sonst den zuletzt gewählten.
  const live = tracks.find((t) => t.slug === player.track?.slug);
  const track = (started && live) || tracks.find((t) => t.slug === selected) || tracks[0];
  const index = tracks.indexOf(track);
  const active = player.track?.slug === track.slug;
  const playing = active && player.playing;
  const loading = active && player.loading;
  const failed = active && player.failed;
  const ended = active && player.ended && !playing;
  const duration = active ? player.duration : (track.duration ?? 0);
  // Ohne gespeicherte Waveform bleibt es bei der Zeitachse (kein Laden der ganzen Datei im Browser).
  const waveform = track.waveform;
  const { level } = player;
  const isList = tracks.length > 1;
  // Persönlicher Link (/s/<token>) oder Tape (/t/<id>): kein Teilen, kein Weg in den Stash.
  const shared = !!(track.shareToken || track.tapeId);

  useEffect(() => adopt(tracks), [adopt, tracks]);

  // Nur anmelden, solange die Steuerung wirklich im Bild ist (nicht unter Kopfzeile oder Mini-Leiste).
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    let unregister: (() => void) | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        unregister?.();
        unregister = entry.isIntersecting ? register(tracks) : undefined;
      },
      { rootMargin: "-64px 0px -80px 0px" },
    );
    observer.observe(controls);
    return () => {
      observer.disconnect();
      unregister?.();
    };
  }, [register, tracks]);

  // Solange noch nichts läuft: Track bereitlegen, damit Länge und Position bedienbar sind.
  useEffect(() => {
    if (!started) cue(tracks, track.slug);
  }, [started, cue, tracks, track.slug]);

  function select(next: number, andPlay: boolean) {
    const target = tracks[next];
    if (!target) return;
    setSelected(target.slug);
    // Ohne Autoplay nur umschalten, wenn nicht gerade ein anderer Track läuft.
    if (!andPlay && player.playing) return;
    cue(tracks, target.slug);
    if (andPlay) player.play();
  }

  /** Spielt eine bestimmte Version des Einzeltracks; ein Klick auf die gewählte pausiert oder startet sie. */
  function pickVersion(n: number) {
    if (n === track.version) return toggle();
    setPicked(n);
    cue(given.map((t) => withVersion(t, n)), track.slug);
    player.play();
  }

  function toggle() {
    if (active) return player.toggle();
    cue(tracks, track.slug);
    player.play();
  }

  function seek(seconds: number) {
    if (!active) {
      cue(tracks, track.slug);
      player.play();
    }
    player.seek(seconds);
  }

  return (
    <div className="space-y-6">
      <section
        aria-label={`Player: ${track.title}`}
        className="player halo p-4 sm:p-7"
        data-playing={playing || undefined}
      >
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          {solo ? null : (
            <h2 className="min-w-0 break-words text-2xl sm:text-4xl">{track.title}</h2>
          )}
          <p className="flex flex-wrap items-center gap-x-2 font-mono text-xs text-muted">
            <StatusLabel status={track.status} />
            <span>
              {(track.versionCount ?? 1) > 1 ? `v${track.version} · ` : ""}
              {track.format.toUpperCase()} · {formatDate(track.uploadedAt)}
            </span>
          </p>
        </div>

        <div className="mt-6">
          <Waveform tall={solo} data={waveform} markers={track.markers} live={active} duration={duration} onSeek={seek} label={`${track.title}: Position`} />
          <div className="mt-1 flex justify-between font-mono text-xs tabular-nums text-muted">
            <Elapsed live={active} />
            <span>{formatTime(duration)}</span>
          </div>
          {track.markers?.length ? (
            <ol aria-label={texte.stash.kapitel} className="mt-2 flex flex-wrap gap-2">
              {track.markers.map((m, i) => (
                <li key={i}>
                  <button
                    type="button"
                    className="foot-toggle"
                    aria-label={`${texte.stash.kapitelSpringen} ${formatTime(m.t)}: ${m.label}`}
                    onClick={() => seek(m.t)}
                  >
                    <span className="tabular-nums text-accent-2">{formatTime(m.t)}</span> {m.label}
                  </button>
                </li>
              ))}
            </ol>
          ) : null}
        </div>

        <div ref={controlsRef} className="mt-3 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 sm:justify-between">
          <div className="flex items-center gap-1 sm:gap-2">
            {isList ? (
              <button type="button" className="ctl" aria-label="Vorheriger Track" disabled={index === 0} onClick={() => select(index - 1, playing)}>
                <PrevIcon className="size-5" />
              </button>
            ) : null}
            <button type="button" className="ctl" aria-label={`${SKIP} Sekunden zurück`} onClick={() => seek(playerTime.get() - SKIP)}>
              <BackIcon className="size-5" />
            </button>
            <button type="button" className={solo ? "ctl-main ctl-solo" : "ctl-main"} aria-label={playing ? "Pause" : "Abspielen"} aria-busy={loading} onClick={toggle}>
              {playing ? <PauseIcon className={solo ? "size-9" : "size-6"} /> : <PlayIcon className={solo ? "ml-1 size-9" : "ml-0.5 size-6"} />}
            </button>
            <button type="button" className="ctl" aria-label={`${SKIP} Sekunden vor`} onClick={() => seek(playerTime.get() + SKIP)}>
              <ForwardIcon className="size-5" />
            </button>
            {isList ? (
              <button type="button" className="ctl" aria-label="Nächster Track" disabled={index === tracks.length - 1} onClick={() => select(index + 1, playing)}>
                <NextIcon className="size-5" />
              </button>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            <button type="button" className="ctl" aria-label={level === 0 ? "Ton einschalten" : "Stummschalten"} aria-pressed={level === 0} onClick={player.toggleMute}>
              <VolumeIcon level={level} className="size-5" />
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={level}
              onChange={(e) => player.changeVolume(Number(e.target.value))}
              aria-label="Lautstärke"
              aria-valuetext={`${Math.round(level * 100)} Prozent`}
              className="volume-range w-28"
              style={{ "--fill": `${level * 100}%` } as CSSProperties}
            />
          </div>
        </div>

        <p role="status" className={failed || loading ? "mt-2 text-center text-sm text-muted" : "sr-only"}>
          {failed ? <span className="text-danger">{texte.stash.audioFehler}</span> : loading ? "Lädt…" : ""}
        </p>

        {active ? <ReactHint /> : null}

        {solo && ended ? (
          <div className="mt-4 border-t border-line pt-4">
            <p className="font-display text-lg">{texte.stash.endeTitel}</p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button type="button" className="btn btn-lime btn-sm" onClick={() => { player.seek(0); player.play(); }}>
                <BackIcon /> {texte.stash.nochmal}
              </button>
              {shared ? null : <ShareButton path={`/stash/wip/${track.slug}`} title={track.title} />}
              {shared ? null : (
                <Link href="/stash" className="btn btn-ghost btn-sm">
                  {texte.stash.mehr} <ArrowIcon />
                </Link>
              )}
            </div>
          </div>
        ) : null}

        {track.notes ? <p className="mt-3 max-w-prose whitespace-pre-line text-muted">{track.notes}</p> : null}

        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4">
          {(solo && ended) || shared ? null : <ShareButton path={`/stash/wip/${track.slug}`} title={track.title} />}
          {track.status === "released" && track.releasedVideoId ? (
            <Link href={`/beats/v/${track.releasedVideoId}`} className="btn btn-ghost btn-sm">
              {texte.stash.zumBeat} <ArrowIcon />
            </Link>
          ) : null}
          {solo && !shared ? (
            <Link href={`/visualizer?track=${track.slug}`} className="btn btn-ghost btn-sm">
              {texte.visualizer.knopf} <ArrowIcon />
            </Link>
          ) : null}
          {solo && (given[0].versions?.length ?? 0) > 1 ? (
            <button type="button" className="btn btn-ghost btn-sm" aria-expanded={abOpen} onClick={() => setAbOpen((open) => !open)}>
              {texte.ab.knopf}
            </button>
          ) : null}
          {track.download ? (
            <a href={audioDownloadUrl(track.slug, track.shareToken, track.audioVersion)} className="btn btn-ghost btn-sm">
              <DownloadIcon /> {texte.stash.download}
            </a>
          ) : null}
        </div>

        {solo && abOpen && given[0].versions ? <AbCompare track={given[0]} onClose={() => setAbOpen(false)} /> : null}

        {solo && track.files?.length ? (
          <div className="mt-4 border-t border-line pt-2">
            <h3 className="flex min-h-11 items-center text-lg">{texte.dateien.hoererTitel}</h3>
            <ul aria-label={texte.dateien.hoererLabel} className="space-y-1">
              {track.files.map((f) => (
                <li key={f.name}>
                  <a href={fileUrl(track.slug, f.name, track.shareToken, track.tapeId)} download className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 py-1 text-accent-2 underline">
                    <DownloadIcon /> <span className="break-all font-mono text-sm">{f.name}</span>
                    <span className="font-mono text-xs text-muted">{formatBytes(f.sizeBytes)}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {track.versions && track.versions.length > 1 ? (
          <details className="mt-4 border-t border-line pt-2">
            <summary className="flex min-h-11 cursor-pointer items-center font-semibold">
              {texte.stash.versionen} ({track.versions.length})
            </summary>
            <ol aria-label={texte.stash.versionen} className="mt-1 space-y-1">
              {[...track.versions].reverse().map((v) => {
                const selected = v.n === track.version;
                const current = v.n === given[0].version;
                return (
                  <li key={v.n} className={`track-row ${selected ? "is-active" : ""}`}>
                    <button
                      type="button"
                      aria-current={selected ? "true" : undefined}
                      aria-label={`${texte.stash.versionWaehlen}: v${v.n}${v.note ? `, ${v.note}` : ""}`}
                      onClick={() => pickVersion(v.n)}
                      className="flex min-w-0 flex-1 items-center gap-4 py-3 pl-3 text-left"
                    >
                      <span className="grid w-7 shrink-0 place-items-center font-mono text-sm text-muted">
                        {selected && playing ? <Equalizer on count={5} className="h-4 w-5" /> : selected ? <PlayIcon /> : null}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="font-mono font-semibold">v{v.n}</span>
                          {current ? <span className="font-mono text-xs text-accent-2">{texte.stash.versionAktuell}</span> : null}
                        </span>
                        <span className="block font-mono text-xs text-muted">{formatDate(v.uploadedAt)}</span>
                        {v.note ? <span className="block break-words text-sm text-muted">{v.note}</span> : null}
                      </span>
                      {v.duration ? <span className="font-mono text-sm tabular-nums text-muted">{formatTime(v.duration)}</span> : null}
                    </button>
                  </li>
                );
              })}
            </ol>
          </details>
        ) : null}

        {solo && (track.lyrics || track.credits?.length) ? (
          <details className="mt-4 border-t border-line pt-2">
            <summary className="flex min-h-11 cursor-pointer items-center font-semibold">{texte.stash.lyricsCredits}</summary>
            {track.credits?.length ? (
              <div className="mt-2">
                <h3 className="text-lg">{texte.stash.credits}</h3>
                <dl className="mt-2 space-y-1 text-sm">
                  {track.credits.map((c, i) => (
                    <div key={i} className="flex flex-wrap gap-x-3">
                      <dt className="text-muted">{c.rolle}</dt>
                      <dd className="break-words">{c.name}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : null}
            {track.lyrics ? (
              <div className="mt-4">
                <h3 className="text-lg">{texte.stash.lyrics}</h3>
                <p className="mt-2 max-w-prose whitespace-pre-line break-words text-muted">{track.lyrics}</p>
              </div>
            ) : null}
          </details>
        ) : null}
      </section>

      {isList ? (
        <ol aria-label={texte.stash.listeLabel} className="space-y-1">
          {tracks.map((t, i) => {
            const current = i === index;
            return (
              <li key={t.slug} className={`track-row ${current ? "is-active" : ""}`}>
                <button
                  type="button"
                  aria-current={current ? "true" : undefined}
                  aria-label={`${t.title} ${current && playing ? "pausieren" : "abspielen"}`}
                  onClick={() => (current ? toggle() : select(i, true))}
                  className="flex min-w-0 flex-1 items-center gap-4 py-3 pl-3 text-left"
                >
                  <span className="grid w-7 shrink-0 place-items-center font-mono text-sm text-muted">
                    {current && playing ? <Equalizer on count={5} className="h-4 w-5" /> : current ? <PlayIcon /> : i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate font-semibold">{t.title}</span>
                      {(t.versionCount ?? 1) > 1 ? <span className="shrink-0 font-mono text-xs text-muted">v{t.version}</span> : null}
                      {isNew(t.uploadedAt) ? <span className="tape-note shrink-0">{texte.stash.neu}</span> : null}
                    </span>
                    <span className="mt-0.5 flex items-center gap-2 font-mono text-xs text-muted">
                      {formatDate(t.uploadedAt)}
                      <StatusLabel status={t.status} />
                    </span>
                  </span>
                  {t.spark ? <Spark values={t.spark} /> : null}
                  {t.duration ? <span className="font-mono text-sm tabular-nums text-muted">{formatTime(t.duration)}</span> : null}
                </button>
                {t.tapeId ? null : <CopyLinkButton path={`/stash/wip/${t.slug}`} title={t.title} />}
                {current && active ? <RowProgress duration={duration} /> : null}
              </li>
            );
          })}
        </ol>
      ) : null}
    </div>
  );
}
