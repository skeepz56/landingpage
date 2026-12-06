"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PauseIcon, PlayIcon } from "@/components/icons";
import { WIP_PLAY_EVENT, audioUrl, usePlayerActions, usePlayerSnapshot } from "@/components/player-provider";
import { formatTime } from "@/components/waveform";
import { texte } from "@/content/texte";
import { AB_FADE_MS, fadeVolumes, loudnessGains, needsResync, type AbSide } from "@/lib/ab";
import { sendListen } from "@/lib/listen-client";
import { playback } from "@/lib/playback";
import type { WipTrack } from "@/lib/types";

const t = texte.ab;
const SIDES: AbSide[] = ["a", "b"];
const LABEL: Record<AbSide, string> = { a: "A", b: "B" };

/** Nur der eigene Start löst WIP_PLAY_EVENT aus; fremde Starts (großer Player, Mini-Leiste) beenden den Vergleich. */
let ownStart = false;

/** Unterstützt dieses Gerät `volume`? (iOS ignoriert es: dort schaltet nur `muted`, ohne Überblendung und ohne Lautheitsangleichung.) */
function volumeWorks(): boolean {
  try {
    const probe = new Audio();
    probe.volume = 0.5;
    return probe.volume === 0.5;
  } catch {
    return false;
  }
}

const versionLabel = (v: { n: number; note?: string }) => `v${v.n}${v.note ? ` · ${v.note.length > 40 ? `${v.note.slice(0, 39)}…` : v.note}` : ""}`;

/**
 * A/B-Vergleich zweier Versionen: zwei <audio>-Elemente laufen gleichzeitig, das inaktive ist stumm. Umschalten entmutet
 * das andere an derselben Stelle (10 ms Überblendung per volume, kein Web-Audio-Routing wegen iOS im Hintergrund).
 * Es spielt immer nur der Vergleich ODER der große Player (Start des einen beendet den anderen). Hörzähler: ein "start" je
 * Vergleichssitzung, keine Meilensteine, damit nichts doppelt zählt.
 */
export function AbCompare({ track, onClose }: { track: WipTrack; onClose: () => void }) {
  const versions = useMemo(() => track.versions ?? [], [track.versions]);
  const { pause } = usePlayerActions();
  const { level } = usePlayerSnapshot();

  const [picks, setPicks] = useState<Record<AbSide, number>>(() => {
    const sorted = [...versions].sort((x, y) => y.n - x.n);
    return { a: sorted[1]?.n ?? sorted[0].n, b: sorted[0].n };
  });
  const [side, setSide] = useState<AbSide>("a");
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState<Record<AbSide, number>>({ a: 0, b: 0 });
  const [match, setMatch] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [failed, setFailed] = useState(false);
  const [canVolume, setCanVolume] = useState(false);

  const els = useRef<Record<AbSide, HTMLAudioElement | null>>({ a: null, b: null });
  const sideRef = useRef<AbSide>("a");
  const playingRef = useRef(false);
  const timeRef = useRef(0);
  const counted = useRef(false);
  const fading = useRef<number[]>([]);

  const info = (s: AbSide) => versions.find((v) => v.n === picks[s]);
  const gains = useMemo(
    () => loudnessGains(versions.find((v) => v.n === picks.a)?.loudness, versions.find((v) => v.n === picks.b)?.loudness),
    [versions, picks],
  );
  const activeGains = match && canVolume ? gains : null;
  const gainsRef = useRef(activeGains);
  const levelRef = useRef(level);

  useEffect(() => {
    gainsRef.current = activeGains;
    levelRef.current = level;
  }, [activeGains, level]);

  useEffect(() => {
    const id = window.setTimeout(() => setCanVolume(volumeWorks()), 0);
    return () => window.clearTimeout(id);
  }, []);

  const cancelFade = () => {
    fading.current.forEach((id) => window.clearTimeout(id));
    fading.current = [];
  };

  /** Ruhezustand: aktives Element hörbar, das andere stumm. */
  const settle = useCallback(() => {
    cancelFade();
    for (const s of SIDES) {
      const el = els.current[s];
      if (!el) continue;
      el.volume = Math.min(1, Math.max(0, levelRef.current * (gainsRef.current?.[s] ?? 1)));
      el.muted = s !== sideRef.current;
    }
  }, []);

  // Nicht bei jedem Umschalten: dort setzt switchTo die Lautstärken selbst (mit Überblendung).
  useEffect(settle, [settle, level, activeGains]);

  // Version gewählt: Quelle laden, an derselben Stelle weiter (und weiter spielen, falls es lief).
  const srcA = audioUrl(track.slug, track.shareToken, picks.a, track.tapeId);
  const srcB = audioUrl(track.slug, track.shareToken, picks.b, track.tapeId);
  useEffect(() => {
    const el = els.current.a;
    if (!el) return;
    el.src = srcA;
    el.currentTime = timeRef.current;
    if (playingRef.current) el.play().catch(() => {});
  }, [srcA]);
  useEffect(() => {
    const el = els.current.b;
    if (!el) return;
    el.src = srcB;
    el.currentTime = timeRef.current;
    if (playingRef.current) el.play().catch(() => {});
  }, [srcB]);

  const pauseAll = useCallback(() => {
    els.current.a?.pause();
    els.current.b?.pause();
    playingRef.current = false;
    setPlaying(false);
  }, []);

  const start = useCallback(async () => {
    const a = els.current.a;
    const b = els.current.b;
    if (!a || !b) return;
    // Ein Player zur Zeit: großer Player und Video stoppen, die den Vergleich nicht beenden.
    pause();
    ownStart = true;
    window.dispatchEvent(new Event(WIP_PLAY_EVENT));
    ownStart = false;
    setFailed(false);
    settle();
    a.currentTime = b.currentTime = timeRef.current;
    try {
      await Promise.all([a.play(), b.play()]);
      playingRef.current = true;
      setPlaying(true);
      if (!counted.current) {
        counted.current = true;
        sendListen(track.slug, track.shareToken, "start", track.tapeId);
      }
    } catch {
      pauseAll();
      setFailed(true);
    }
  }, [pause, settle, pauseAll, track.slug, track.shareToken, track.tapeId]);

  const toggle = useCallback(() => {
    if (playingRef.current) pauseAll();
    else void start();
  }, [pauseAll, start]);

  /** Gleiche Stelle, kurze Überblendung; das andere Element läuft synchron mit und wird nur entmutet. */
  const switchTo = useCallback(
    (next: AbSide) => {
      const from = sideRef.current;
      if (next === from) return;
      const fromEl = els.current[from];
      const toEl = els.current[next];
      if (!fromEl || !toEl) return;
      if (needsResync(fromEl.currentTime, toEl.currentTime, 0.02)) toEl.currentTime = fromEl.currentTime;
      cancelFade();
      toEl.muted = false;
      const steps = [0.34, 0.67, 1];
      steps.forEach((p, i) => {
        fading.current.push(
          window.setTimeout(() => {
            const vols = fadeVolumes(levelRef.current, gainsRef.current, from, next, p);
            fromEl.volume = Math.min(1, vols[from]);
            toEl.volume = Math.min(1, vols[next]);
            if (i === steps.length - 1) {
              fromEl.muted = true;
              fromEl.volume = Math.min(1, levelRef.current);
            }
          }, (AB_FADE_MS / steps.length) * i),
        );
      });
      sideRef.current = next;
      setSide(next);
      const v = versions.find((x) => x.n === picks[next]);
      setAnnouncement(`${t.aktiv} ${LABEL[next]}: ${v ? versionLabel(v) : ""}`);
    },
    [versions, picks],
  );

  function seek(to: number) {
    for (const s of SIDES) if (els.current[s]) els.current[s].currentTime = to;
    timeRef.current = to;
    setTime(to);
  }

  // Zeit nachführen, das inaktive Element synchron halten.
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      const act = els.current[sideRef.current];
      const other = els.current[sideRef.current === "a" ? "b" : "a"];
      if (act) {
        timeRef.current = act.currentTime;
        if (now - last > 200) {
          last = now;
          setTime(act.currentTime);
          if (other && other.readyState >= 2 && needsResync(act.currentTime, other.currentTime)) other.currentTime = act.currentTime;
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  // Ein Player zur Zeit: fremder Start (WIP-Player, Mini-Leiste) oder ein laufendes YouTube-Video beendet den Vergleich.
  useEffect(() => {
    const onOther = () => {
      if (!ownStart) pauseAll();
    };
    window.addEventListener(WIP_PLAY_EVENT, onOther);
    const unsubscribe = playback.subscribe(() => {
      if (playback.get()?.playing) pauseAll();
    });
    return () => {
      window.removeEventListener(WIP_PLAY_EVENT, onOther);
      unsubscribe();
    };
  }, [pauseAll]);

  // Kürzel A / B nur mit Fokus im Player (WCAG 2.1.4, wie die übrigen Player-Kürzel).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key !== "a" && key !== "b") return;
      const target = e.target as Element;
      if (!target.closest?.(".player") || target.closest("textarea, select, [contenteditable], input:not([type=range]):not([type=checkbox])")) return;
      switchTo(key);
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [switchTo]);

  // Beim Verlassen alles anhalten und Verbindungen schließen.
  useEffect(() => {
    const a = els.current.a;
    const b = els.current.b;
    return () => {
      cancelFade();
      for (const el of [a, b]) {
        if (!el) continue;
        el.pause();
        el.removeAttribute("src");
        el.load();
      }
    };
  }, []);

  const total = Math.max(duration.a, duration.b);
  const loudnessMissing = !gains;

  return (
    <section
      aria-label={t.titel}
      className="mt-4 border-t border-line pt-4"
      onKeyDown={(e) => {
        // K gehört im Vergleich dem Vergleich, nicht dem großen Player.
        if (e.key.toLowerCase() === "k" && !e.metaKey && !e.ctrlKey && !e.altKey && !(e.target as Element).closest("input:not([type=range]):not([type=checkbox]), textarea, select")) {
          e.preventDefault();
          toggle();
        }
      }}
    >
      <h3 className="text-lg">{t.titel}</h3>
      <p className="mt-1 text-sm text-muted">{t.hinweis}</p>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {SIDES.map((s) => {
          const active = side === s;
          return (
            <div key={s} className={`rounded-lg border p-3 ${active ? "border-accent-2" : "border-line"}`}>
              <label className="block">
                <span className="label">{t.version} {LABEL[s]}</span>
                <select
                  value={picks[s]}
                  onChange={(e) => setPicks((p) => ({ ...p, [s]: Number(e.target.value) }))}
                  className="field"
                >
                  {[...versions].reverse().map((v) => (
                    <option key={v.n} value={v.n}>
                      {versionLabel(v)}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className={`btn btn-sm mt-3 w-full ${active ? "btn-lime" : "btn-ghost"}`}
                aria-pressed={active}
                aria-label={`${LABEL[s]} ${t.hoeren}${info(s) ? `: ${versionLabel(info(s)!)}` : ""}`}
                onClick={() => switchTo(s)}
              >
                {LABEL[s]}
              </button>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">
        <button type="button" className="ctl-main" aria-label={playing ? t.pause : t.abspielen} onClick={toggle}>
          {playing ? <PauseIcon className="size-6" /> : <PlayIcon className="ml-0.5 size-6" />}
        </button>
        <label className="flex min-w-0 flex-1 basis-48 items-center gap-3">
          <span className="font-mono text-xs tabular-nums text-muted">{formatTime(time)}</span>
          <input
            type="range"
            min={0}
            max={total || 1}
            step={0.1}
            value={Math.min(time, total || 1)}
            onChange={(e) => seek(Number(e.target.value))}
            aria-label={t.position}
            aria-valuetext={`${formatTime(time)} ${t.von} ${formatTime(total)}`}
            className="seek-range min-w-0 flex-1"
          />
          <span className="font-mono text-xs tabular-nums text-muted">{formatTime(total)}</span>
        </label>
      </div>

      <label className="mt-2 flex min-h-11 items-center gap-3">
        <input
          type="checkbox"
          className="size-5"
          checked={match}
          disabled={loudnessMissing || !canVolume}
          aria-describedby="ab-loudness-hint"
          onChange={(e) => setMatch(e.target.checked)}
        />
        {t.lautheit}
      </label>
      <p id="ab-loudness-hint" className="text-sm text-muted">
        {!canVolume ? t.lautheitGeraet : loudnessMissing ? t.lautheitFehlt : t.lautheitHinweis}
      </p>

      <p className="mt-2 text-sm text-muted">{t.kuerzel}</p>
      <p role="status" className={failed ? "mt-2 text-danger" : "sr-only"}>{failed ? t.fehler : announcement}</p>

      <button type="button" className="btn btn-sm btn-ghost mt-3" onClick={onClose}>
        {t.schliessen}
      </button>

      {SIDES.map((s) => (
        <audio
          key={s}
          ref={(el) => {
            els.current[s] = el;
          }}
          preload="auto"
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d)) setDuration((cur) => ({ ...cur, [s]: d }));
          }}
          onError={() => {
            setFailed(true);
            pauseAll();
          }}
          onEnded={() => {
            if (sideRef.current !== s) return;
            pauseAll();
            seek(0);
          }}
        />
      ))}
    </section>
  );
}
