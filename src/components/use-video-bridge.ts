"use client";

import { useEffect, useRef, type RefObject } from "react";
import { reactive } from "@/lib/reactive";
import { bpm } from "@/content/bpm";
import { playback } from "@/lib/playback";
import { WIP_PLAY_EVENT, usePlayerActions, usePlayerSnapshot } from "@/components/player-provider";
import { differs, fromPercent, toPercent } from "@/lib/video-volume";

const ORIGIN = "https://www.youtube-nocookie.com";
export const YOUTUBE_ORIGIN = ORIGIN;

/**
 * Hängt sich an das YouTube-iframe (Protokoll der iframe-API): Status und Position gehen an `playback` und `reactive`,
 * ein WIP-Track pausiert das Video. Gilt für Karten und die Radio-Leiste.
 */
export function useVideoBridge(frame: RefObject<HTMLIFrameElement | null>, videoId: string, loaded: boolean, given?: number) {
  const { pause, changeVolume, setMuted } = usePlayerActions();
  const { volume, muted } = usePlayerSnapshot();
  const heardRef = useRef(false);
  /** Zuletzt an den Player gesendet (Echo-Schutz) und wann. */
  const sentRef = useRef<{ percent?: number; muted?: boolean; at: number }>({ at: 0 });

  /** Gemeinsame Lautstärke und Stumm-Zustand an den Player schicken. */
  const pushVolume = useRef<() => void>(() => {});
  useEffect(() => {
    pushVolume.current = () => {
      const win = frame.current?.contentWindow;
      if (!win) return;
      const percent = toPercent(volume);
      const command = (func: string, args: unknown[]) =>
        win.postMessage(JSON.stringify({ event: "command", func, args }), ORIGIN);
      command("setVolume", [percent]);
      command(muted ? "mute" : "unMute", []);
      sentRef.current = { percent, muted, at: Date.now() };
    };
    // Ändert sich die gemeinsame Lautstärke, während das Video geladen ist und antwortet, geht sie erneut an den Player.
    if (loaded && heardRef.current) pushVolume.current();
  }, [volume, muted, loaded, frame]);

  useEffect(() => {
    if (!loaded) return;
    let state = -1;
    let heard = false;
    heardRef.current = false;
    const send = (message: object) =>
      frame.current?.contentWindow?.postMessage(JSON.stringify(message), ORIGIN);
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || typeof event.data !== "string") return;
      let data: { info?: unknown };
      try {
        data = JSON.parse(event.data);
      } catch {
        return;
      }
      // Der Player schickt "infoDelivery" (info = Objekt) und "onStateChange" (info = Zahl).
      let info: { playerState?: number; currentTime?: number; volume?: number; muted?: boolean } | undefined;
      if (typeof data.info === "number") info = { playerState: data.info };
      else if (data.info && typeof data.info === "object") info = data.info;
      if (!info) return;
      if (!heard) {
        heard = true;
        window.clearInterval(hello);
        send({ event: "command", func: "addEventListener", args: ["onStateChange"] });
        heardRef.current = true;
        pushVolume.current();
      } else if (Date.now() - sentRef.current.at > 800) {
        // Der Player meldet eine andere Lautstärke als gesendet: Nutzer hat YouTubes eigenen Regler benutzt.
        const sent = sentRef.current;
        if (typeof info.volume === "number" && differs(info.volume, sent.percent)) {
          sentRef.current = { ...sent, percent: info.volume };
          changeVolume(fromPercent(info.volume));
        }
        if (typeof info.muted === "boolean" && info.muted !== sent.muted) {
          sentRef.current = { ...sentRef.current, muted: info.muted };
          setMuted(info.muted);
        }
      }
      if (typeof info.playerState === "number" && info.playerState !== state) {
        state = info.playerState;
        if (state === 1) {
          pause();
          reactive.autoOn();
          playback.setPlaying(videoId, true);
        } else if (state === 0 || state === 2) {
          playback.setPlaying(videoId, false);
          if (state === 0) playback.ended(videoId);
        }
      }
      if (state !== 1) reactive.videoStopped(videoId);
      else {
        // Ohne currentTime (z. B. direkt nach onStateChange) läuft die Position ab der letzten bekannten Zeit weiter.
        const time = typeof info.currentTime === "number" ? info.currentTime : undefined;
        reactive.videoPlaying(videoId, time, given || bpm.videos[videoId] || 0);
      }
    };
    // Nie zwei Quellen gleichzeitig: Video und WIP-Track pausieren sich gegenseitig.
    pause();
    const stopVideo = () => send({ event: "command", func: "pauseVideo", args: [] });
    window.addEventListener(WIP_PLAY_EVENT, stopVideo);
    // Der Player antwortet erst, wenn er geladen ist: kurz wiederholt anmelden.
    let tries = 0;
    // Sobald die erste Nachricht des Players ankommt, ist die Anmeldung geglückt.
    const hello = window.setInterval(() => {
      send({ event: "listening", id: videoId, channel: "widget" });
      if (++tries >= 60) window.clearInterval(hello);
    }, 500);
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      window.removeEventListener(WIP_PLAY_EVENT, stopVideo);
      window.clearInterval(hello);
      heardRef.current = false;
      reactive.videoStopped(videoId);
    };
  }, [loaded, videoId, pause, given, frame, changeVolume, setMuted]);

}
