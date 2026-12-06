"use client";

import { useEffect, useRef } from "react";
import { reactive } from "@/lib/reactive";
import { useReactive } from "@/components/reactive-toggle";
import { usePaused } from "@/lib/effects";

const VERTEX = "attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }";

// Wärmebild-Wellen: Ringe aus zwei Quellen am Rand, die Mitte bleibt dunkel.
const FRAGMENT = `
precision mediump float;
uniform vec2 size;
uniform float time, beat, hue, dim;

vec3 thermal(float t) {
  vec3 c = vec3(0.055, 0.047, 0.063);
  c = mix(c, vec3(0.30, 0.20, 0.72), smoothstep(0.04, 0.26, t));
  c = mix(c, vec3(0.66, 0.65, 1.00), smoothstep(0.26, 0.44, t));
  c = mix(c, vec3(0.45, 0.95, 0.95), smoothstep(0.44, 0.57, t));
  c = mix(c, vec3(0.80, 0.98, 0.36), smoothstep(0.57, 0.72, t));
  c = mix(c, vec3(1.00, 0.66, 0.48), smoothstep(0.74, 0.96, t));
  return c;
}

vec3 rotateHue(vec3 c, float a) {
  const vec3 k = vec3(0.57735);
  return c * cos(a) + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - cos(a));
}

float source(vec2 uv, vec2 at, vec2 squash, float reach, float phase) {
  vec2 d = (uv - at) * squash;
  d += 0.06 * vec2(sin(d.y * 5.0 + time * 0.31 + phase), cos(d.x * 4.0 - time * 0.27 + phase));
  float r = length(d);
  float ring = 0.5 + 0.5 * sin(r * 24.0 - time * 0.55 - beat * 1.6 + phase);
  float fall = smoothstep(reach * (1.0 + beat * 0.1), 0.0, r);
  return fall * (0.28 + 0.72 * ring * ring);
}

void main() {
  float unit = max(size.x, size.y);
  vec2 uv = gl_FragCoord.xy / unit;
  vec2 max_uv = size / unit;
  float t = source(uv, vec2(max_uv.x * 1.02, max_uv.y * 1.04), vec2(0.85, 1.25), 0.62, 0.0);
  t = max(t, 0.82 * source(uv, vec2(-0.08, max_uv.y * 0.02), vec2(1.2, 0.9), 0.46, 2.4));
  vec3 color = thermal(t * (0.86 + beat * 0.14));
  // Gedämpft, damit Text darüber lesbar bleibt.
  color = mix(vec3(0.055, 0.047, 0.063), rotateHue(color, hue), dim);
  gl_FragColor = vec4(color, 1.0);
}`;

/**
 * `stage`: zweite, eingebettete Instanz (Visualizer-Vollbild). Sie schreibt nichts in `:root`, sondern liest --beat und --hue,
 * die das globale Lichtfeld setzt, und füllt ihren Eltern-Container statt das Fenster.
 */
export function LightField({ stage = false }: { stage?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const on = useReactive();
  const paused = usePaused();
  /** Stand der Wellen, damit Anhalten das Bild einfriert statt zurückzusetzen. */
  const state = useRef({ time: 8, hue: 0 });

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const root = document.documentElement;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
    const reacting = on && !paused;
    const kept = state.current;
    if (!stage) root.toggleAttribute("data-reactive", reacting);

    // Touch-Geräte: noch gröber, spart Akku.
    const scale = window.matchMedia("(pointer: coarse)").matches ? 0.3 : 0.4;
    let draw = (time: number, beat: number, hue: number) => void [time, beat, hue];
    let program: WebGLProgram | null = null;
    /** Shader und Puffer aufbauen; nach webglcontextrestored erneut. */
    function setup() {
      if (!gl) return;
      program = gl.createProgram()!;
      for (const [type, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
        const shader = gl.createShader(type)!;
        gl.shaderSource(shader, code);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
      }
      gl.linkProgram(program);
      if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.useProgram(program);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const p = gl.getAttribLocation(program, "p");
        gl.enableVertexAttribArray(p);
        gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
        const [size, uTime, uBeat, uHue, uDim] = ["size", "time", "beat", "hue", "dim"].map((n) => gl.getUniformLocation(program!, n));
        draw = (time, beat, hue) => {
          // Niedrige Auflösung: weicher Look und kaum GPU-Last.
          const w = Math.max(1, Math.round(canvas!.clientWidth * scale));
          const h = Math.max(1, Math.round(canvas!.clientHeight * scale));
          if (canvas!.width !== w || canvas!.height !== h) {
            canvas!.width = w;
            canvas!.height = h;
            gl.viewport(0, 0, w, h);
          }
          gl.uniform2f(size, w, h);
          gl.uniform1f(uTime, time);
          gl.uniform1f(uBeat, beat);
          gl.uniform1f(uHue, (hue * Math.PI) / 180);
          // Nie dunkler als im Ruhezustand, bei Schlägen heller.
          gl.uniform1f(uDim, 0.9 + (reacting ? beat * 0.1 : 0));
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        };
      }
    }
    setup();

    let beat = 0;
    let { hue, time } = kept;
    let last = 0;
    let frame = 0;
    const render = (now: number) => {
      frame = requestAnimationFrame(render);
      if (document.hidden) return;
      // Läuft Musik und reagiert die Seite: 30 fps, sonst genügt eine ruhige, sparsame Rate.
      if (now - last < (reacting && reactive.active() ? 33 : 83)) return;
      const delta = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (stage) {
        const style = getComputedStyle(root);
        const given = parseFloat(style.getPropertyValue("--beat"));
        beat = reacting && Number.isFinite(given) ? given : 0;
        const turn = parseFloat(style.getPropertyValue("--hue"));
        if (Number.isFinite(turn)) hue = turn;
        time += delta * (on ? 1 + beat * 2 : 1);
        kept.time = time;
        kept.hue = hue;
        draw(calm ? 8 : time, calm ? 0 : beat, hue);
        return;
      }
      const punch = reacting ? reactive.punch() : 0;
      // Schnell anschlagen, langsam ausklingen: pulsiert, ohne zu flackern.
      beat += (punch - beat) * (punch > beat ? 0.55 : 0.18);
      time += delta * (on ? 1 + beat * 2 : 1);
      if (reacting) {
        hue = (hue + delta * (4 + beat * 45)) % 360;
        root.style.setProperty("--beat", calm ? "0" : beat.toFixed(3));
        root.style.setProperty("--hue", hue.toFixed(1));
      }
      kept.time = time;
      kept.hue = hue;
      draw(calm ? 8 : time, calm ? 0 : beat, hue);
    };

    // Verlorener Grafikkontext (z. B. Hintergrund auf Mobilgeräten): Schleife anhalten, danach neu aufbauen.
    const lost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(frame);
      frame = 0;
      draw = () => {};
    };
    const restored = () => {
      setup();
      last = 0;
      if (animated && !document.hidden && !frame) frame = requestAnimationFrame(render);
    };
    // Verdeckter Tab: nichts zeichnen.
    const visibility = () => {
      if (!animated) return;
      if (document.hidden) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else if (!frame) {
        last = 0;
        frame = requestAnimationFrame(render);
      }
    };
    const animated = !(paused || (calm && !on));
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", restored);
    document.addEventListener("visibilitychange", visibility);

    const still = () => draw(calm ? 8 : kept.time, 0, kept.hue);
    if (!animated) {
      still();
      window.addEventListener("resize", still);
    } else if (!document.hidden) {
      frame = requestAnimationFrame(render);
    }

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", still);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
      document.removeEventListener("visibilitychange", visibility);
      if (!stage) {
        root.style.removeProperty("--beat");
        root.style.removeProperty("--hue");
      }
      if (gl && program) gl.deleteProgram(program);
    };
  }, [on, paused, stage]);

  return <canvas ref={ref} aria-hidden="true" className={stage ? "light-stage" : "light-field"} />;
}
