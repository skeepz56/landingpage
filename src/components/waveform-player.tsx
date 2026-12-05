"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";

/** Hochauflösende Peak-Auflösung; wird beim Zeichnen auf die Canvas-Breite resampelt. */
const PEAK_RESOLUTION = 2000;
/** Horizontaler Abstand pro Balken in CSS-Pixeln (2px Balken + 1px Lücke). */
const BAR_PITCH = 3;
const VOLUME_KEY = "skeepz:wip-volume";
const SKIP_SECONDS = 5;
const PAGE_SECONDS = 10;

export function formatTime(s?: number): string {
  if (s == null || !Number.isFinite(s) || s < 0) return "0:00";
  const total = Math.round(s);
  const m = Math.floor(total / 60);
  const sec = (total % 60).toString().padStart(2, "0");
  return `${m}:${sec}`;
}

function drawPeaks(canvas: HTMLCanvasElement, peaks: number[], progress: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = Math.max(1, Math.floor(w * dpr));
  canvas.height = Math.max(1, Math.floor(h * dpr));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  if (w <= 0 || h <= 0) return;

  const styles = getComputedStyle(document.documentElement);
  const played = styles.getPropertyValue("--color-accent").trim() || "#b9b0ff";
  const idle = styles.getPropertyValue("--color-line-strong").trim() || "#423c55";
  const head = styles.getPropertyValue("--color-ink").trim() || "#f4f0ff";

  // Balkenanzahl aus der realen Breite → feine, einzelne Peaks statt grober Blöcke.
  const bars = Math.max(24, Math.floor(w / BAR_PITCH));
  const pitch = w / bars;
  const barW = Math.max(1, pitch - 1);
  const radius = Math.min(barW / 2, 1);
  const source = peaks.length || 1;
  const step = source / bars;
  const playedX = Math.min(1, Math.max(0, progress)) * w;

  for (let i = 0; i < bars; i++) {
    const start = Math.floor(i * step);
    const end = Math.max(start + 1, Math.floor((i + 1) * step));
    let amp = 0;
    for (let j = start; j < end && j < source; j++) {
      if (peaks[j] > amp) amp = peaks[j];
    }
    const barH = Math.max(2, amp * h);
    const x = i * pitch;
    const y = (h - barH) / 2;
    ctx.fillStyle = x <= playedX ? played : idle;
    if (typeof ctx.roundRect === "function") {
      ctx.beginPath();
      ctx.roundRect(x, y, barW, barH, radius);
      ctx.fill();
    } else {
      ctx.fillRect(x, y, barW, barH);
    }
  }

  // Dünner Playhead macht die exakte Position auch bei feinen Balken lesbar.
  if (progress > 0.0005 && progress < 0.9995) {
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = head;
    ctx.fillRect(playedX - 0.75, 0, 1.5, h);
    ctx.globalAlpha = 1;
  }
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function WaveformPlayer({
  src,
  title,
  fallbackDuration,
}: {
  src: string;
  title: string;
  fallbackDuration?: number;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const peaksRef = useRef<number[]>(Array.from({ length: 96 }, () => 0.28));
  const loadedRef = useRef(false);
  const draggingRef = useRef(false);
  const lastVolumeRef = useRef(0.85);
  const pendingSeekRef = useRef<number | null>(null);
  const [duration, setDuration] = useState<number | undefined>(fallbackDuration);
  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [muted, setMuted] = useState(false);

  const silent = muted || volume === 0;

  const redraw = useCallback(() => {
    const a = audioRef.current;
    const c = canvasRef.current;
    if (!a || !c) return;
    const d = Number.isFinite(a.duration) && a.duration > 0 ? a.duration : duration;
    drawPeaks(c, peaksRef.current, d ? a.currentTime / d : 0);
  }, [duration]);

  // Echte Waveform via Web Audio — erst wenn sichtbar (kein Voll-Decode aller Zeilen beim Load).
  const loadWaveform = useCallback(async () => {
    if (loadedRef.current) return;
    loadedRef.current = true;
    try {
      const res = await fetch(src);
      const buf = await res.arrayBuffer();
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      const audioBuf = await ctx.decodeAudioData(buf.slice(0));
      const data = audioBuf.getChannelData(0);
      const n = PEAK_RESOLUTION;
      const block = Math.max(1, Math.floor(data.length / n));
      const peaks: number[] = [];
      for (let i = 0; i < n; i++) {
        let max = 0;
        let sum = 0;
        const start = i * block;
        for (let j = 0; j < block; j++) {
          const v = data[start + j] || 0;
          const abs = Math.abs(v);
          if (abs > max) max = abs;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / block);
        // Max betont Transienten, RMS hält leise Passagen sichtbar.
        peaks.push(0.68 * max + 0.32 * rms);
      }
      const loudest = Math.max(...peaks, 0.0001);
      const norm = peaks.map((v) => Math.min(1, Math.pow(v / loudest, 0.9)));
      await ctx.close();
      peaksRef.current = norm;
      if (Number.isFinite(audioBuf.duration)) {
        setDuration((prev) => (prev != null && Number.isFinite(prev) ? prev : audioBuf.duration));
        // Klick vor dem Decode: Position jetzt anwenden.
        const pending = pendingSeekRef.current;
        if (pending != null) {
          pendingSeekRef.current = null;
          const a = audioRef.current;
          const t = clamp(pending, 0, 1) * audioBuf.duration;
          if (a) {
            try {
              a.currentTime = t;
            } catch {
              /* Seek wird nach Metadaten nachgeholt */
            }
          }
          setCurrent(t);
          const canvas = canvasRef.current;
          if (canvas) drawPeaks(canvas, norm, clamp(pending, 0, 1));
          return;
        }
      }
      redraw();
    } catch {
      loadedRef.current = false; // Fallback-Balken bleiben; kein Fehler-UI
    }
  }, [src, redraw]);

  // Einmalig Fallback-Balken zeichnen.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) drawPeaks(canvas, peaksRef.current, 0);
  }, []);

  // Waveform erst dekodieren, wenn sie (fast) sichtbar ist.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (typeof IntersectionObserver === "undefined") {
      const id = window.setTimeout(() => void loadWaveform(), 0);
      return () => window.clearTimeout(id);
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          void loadWaveform();
        }
      },
      { rootMargin: "200px" },
    );
    io.observe(canvas);
    return () => io.disconnect();
  }, [loadWaveform]);

  // Bei Breitenänderung neu zeichnen (Balkenanzahl hängt an der Breite).
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => redraw());
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [redraw]);

  // Flüssiger Fortschritt während der Wiedergabe (timeupdate feuert nur ~4×/s).
  useEffect(() => {
    if (!playing) return;
    let id = 0;
    const tick = () => {
      redraw();
      id = window.requestAnimationFrame(tick);
    };
    id = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(id);
  }, [playing, redraw]);

  // Lautstärke/Mute auf das Audio-Element anwenden.
  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    a.volume = clamp(volume, 0, 1);
    a.muted = muted;
  }, [volume, muted]);

  // Gespeicherte Lautstärke nach dem Mount übernehmen (kein Hydration-Mismatch).
  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(VOLUME_KEY);
        if (raw == null) return;
        const v = Number(raw);
        if (Number.isFinite(v) && v >= 0 && v <= 1) {
          setVolume(v);
          if (v > 0) lastVolumeRef.current = v;
        }
      } catch {
        /* localStorage blockiert → Default bleibt */
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const persistVolume = useCallback((v: number) => {
    try {
      window.localStorage.setItem(VOLUME_KEY, String(v));
    } catch {
      /* ignorieren */
    }
  }, []);

  const seekSeconds = useCallback(
    (seconds: number) => {
      const a = audioRef.current;
      if (!a) return;
      const d = Number.isFinite(a.duration) && a.duration > 0 ? a.duration : duration;
      if (!d || !Number.isFinite(d)) return;
      const t = clamp(seconds, 0, d);
      try {
        a.currentTime = t;
      } catch {
        return;
      }
      setCurrent(t);
      redraw();
    },
    [duration, redraw],
  );

  const seekRatio = useCallback(
    (ratio: number) => {
      const a = audioRef.current;
      if (!a) return;
      const d = Number.isFinite(a.duration) && a.duration > 0 ? a.duration : duration;
      if (!d || !Number.isFinite(d)) {
        // Dauer noch unbekannt (preload="none"): Position merken und nach Decode anwenden.
        pendingSeekRef.current = clamp(ratio, 0, 1);
        void loadWaveform();
        return;
      }
      seekSeconds(clamp(ratio, 0, 1) * d);
    },
    [duration, seekSeconds, loadWaveform],
  );

  const togglePlay = useCallback(() => {
    const a = audioRef.current;
    if (!a) return;
    void loadWaveform();
    if (a.paused) {
      a.play().catch(() => setPlaying(false));
    } else {
      a.pause();
    }
  }, [loadWaveform]);

  function toggleMute() {
    if (silent) {
      const restore = lastVolumeRef.current > 0 ? lastVolumeRef.current : 0.85;
      setMuted(false);
      setVolume(restore);
      persistVolume(restore);
    } else {
      lastVolumeRef.current = volume;
      setMuted(true);
    }
  }

  function onVolumeChange(v: number) {
    setVolume(v);
    if (v > 0) {
      setMuted(false);
      lastVolumeRef.current = v;
    }
    persistVolume(v);
  }

  const ratioFromPointer = (e: ReactPointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    return (e.clientX - rect.left) / rect.width;
  };

  const total = duration ?? 0;
  const volumePct = Math.round((silent ? 0 : volume) * 100);

  return (
    <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-2">
      <button
        type="button"
        aria-label={playing ? `${title} pausieren` : `${title} abspielen`}
        aria-pressed={playing}
        onClick={togglePlay}
        className="grid size-11 shrink-0 place-items-center rounded-full bg-accent text-accent-ink shadow-[0_0_34px_-8px_rgba(185,176,255,0.95)] transition-transform hover:scale-105"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-4">
          {playing ? <path d="M6 5h4v14H6zM14 5h4v14h-4z" /> : <path d="M8 5v14l11-7z" />}
        </svg>
      </button>

      <div
        role="slider"
        tabIndex={0}
        aria-label={`${title}: Wiedergabeposition`}
        aria-valuemin={0}
        aria-valuemax={Math.max(0, Math.round(total))}
        aria-valuenow={Math.max(0, Math.min(Math.round(total), Math.round(current)))}
        aria-valuetext={`${formatTime(current)} von ${formatTime(total)}`}
        aria-orientation="horizontal"
        onPointerDown={(e) => {
          if (e.pointerType === "mouse" && e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          draggingRef.current = true;
          void loadWaveform();
          seekRatio(ratioFromPointer(e));
        }}
        onPointerMove={(e) => {
          if (draggingRef.current) seekRatio(ratioFromPointer(e));
        }}
        onPointerUp={(e) => {
          draggingRef.current = false;
          try {
            e.currentTarget.releasePointerCapture(e.pointerId);
          } catch {
            /* bereits freigegeben */
          }
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
        }}
        onKeyDown={(e) => {
          const a = audioRef.current;
          const pos = a ? a.currentTime : current;
          if (e.key === "ArrowRight" || e.key === "ArrowUp") {
            e.preventDefault();
            seekSeconds(pos + SKIP_SECONDS);
          } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
            e.preventDefault();
            seekSeconds(pos - SKIP_SECONDS);
          } else if (e.key === "PageUp") {
            e.preventDefault();
            seekSeconds(pos + PAGE_SECONDS);
          } else if (e.key === "PageDown") {
            e.preventDefault();
            seekSeconds(pos - PAGE_SECONDS);
          } else if (e.key === "Home") {
            e.preventDefault();
            seekSeconds(0);
          } else if (e.key === "End") {
            e.preventDefault();
            seekSeconds(total);
          }
        }}
        className="relative min-w-[7rem] flex-1 cursor-pointer touch-pan-y rounded-sm"
      >
        <canvas ref={canvasRef} aria-hidden="true" className="block h-12 w-full" />
      </div>

      <span className="meta shrink-0 tabular-nums" aria-label="Dauer">
        {formatTime(current)} <span className="text-muted/50">/</span> {formatTime(duration)}
      </span>

      <div className="ml-auto flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={toggleMute}
          aria-label={silent ? `${title}: Ton einschalten` : `${title}: stummschalten`}
          aria-pressed={silent}
          className="grid size-8 place-items-center rounded-full text-muted transition-colors hover:bg-white/5 hover:text-ink"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4">
            <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
            {silent ? (
              <path
                d="M16 9l5 6M21 9l-5 6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            ) : (
              <>
                <path
                  d="M16 9.2a4 4 0 010 5.6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
                {volume > 0.5 ? (
                  <path
                    d="M18.4 6.6a7.2 7.2 0 010 10.8"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                ) : null}
              </>
            )}
          </svg>
        </button>

        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={silent ? 0 : volume}
          onChange={(e) => onVolumeChange(Number(e.target.value))}
          aria-label={`${title}: Lautstärke`}
          aria-valuetext={`${volumePct} Prozent${silent ? ", stumm" : ""}`}
          className="volume-range w-20 shrink-0 cursor-pointer sm:w-24"
          style={
            {
              "--range-bg": `linear-gradient(to right, var(--color-accent) ${volumePct}%, var(--color-line-strong) ${volumePct}%)`,
            } as CSSProperties
          }
        />
      </div>

      <audio
        ref={audioRef}
        src={src}
        preload="none"
        className="hidden"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setCurrent(total);
          redraw();
        }}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d)) setDuration(d);
          const pending = pendingSeekRef.current;
          if (pending != null && Number.isFinite(d)) {
            pendingSeekRef.current = null;
            const t = clamp(pending, 0, 1) * d;
            try {
              e.currentTarget.currentTime = t;
            } catch {
              /* ignorieren */
            }
            setCurrent(t);
          }
          redraw();
        }}
        onDurationChange={redraw}
        onTimeUpdate={(e) => {
          setCurrent(e.currentTarget.currentTime);
          redraw();
        }}
        onSeeked={redraw}
      >
        <a href={src}>{title}</a>
      </audio>
    </div>
  );
}
