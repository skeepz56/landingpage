import type { Stat } from "@/lib/stats-marks";
import type { Credit, Marker, WipStatus } from "@/lib/wip-format";

/** Fertiger Beat, der auf YouTube liegt. Nur verifizierbare Felder. */
export interface Beat {
  /** interne ID (= YouTube videoId) */
  id: string;
  /** URL-sicherer Slug für /beats/[slug] */
  slug: string;
  title: string;
  /** Name von Hand (src/content/beats-auswahl.ts), sonst aus dem Titel erkannt */
  name?: string;
  youtubeId: string;
  /** ISO-Datum der Veröffentlichung */
  publishedAt: string;
  thumbnail: string;
  youtubeUrl: string;
  /** Titel enthält "FREE" – keine Lizenz-Zusage, nur Hinweis aus dem Titel */
  free: boolean;
  genre?: string;
  /** Tempo, Tonart, Stimmungen, Serie, Collabs: von Hand gepflegt (lib/beat-meta.ts), sonst nicht gesetzt */
  bpm?: number;
  musicalKey?: string;
  moods?: string[];
  series?: string;
  collaborators?: { name: string; url?: string }[];
  /** Länge in Sekunden (nur aus der YouTube Data API) */
  seconds?: number;
}

/** Vorberechnete Waveform je Abschnitt (0–255): peak = Außenform, rms = innerer Kern (siehe lib/waveform). */
export interface WaveformData {
  peak: number[];
  rms: number[];
  /** Gesamt-RMS der Datei (0–1), nur beim Upload berechnet; fehlt bei älteren Uploads. Wird je Version gespeichert, nicht in der Waveform. */
  loudness?: number;
}

/** Eine Version eines Tracks für Hörer (nur auf Einzelseiten mitgeliefert). */
export interface WipVersionInfo {
  n: number;
  format: string;
  uploadedAt: string;
  note?: string;
  duration?: number;
  waveform?: WaveformData;
  /** Gesamt-RMS für die Lautheitsangleichung im A/B-Vergleich */
  loudness?: number;
}

/** WIP-Track, wie er an den Browser geht (ohne Speicherpfade oder Secrets). */
export interface WipTrack {
  slug: string;
  title: string;
  format: string;
  uploadedAt: string;
  download: boolean;
  notes?: string;
  status: WipStatus;
  /** YouTube-ID des fertigen Beats (Link /beats/v/<id>) */
  releasedVideoId?: string;
  /** Nur auf Einzelseiten */
  lyrics?: string;
  credits?: Credit[];
  markers?: Marker[];
  /** ~60 Peak-Werte (0–255) für die Mini-Waveform in der Playlist */
  spark?: number[];
  duration?: number;
  waveform?: WaveformData;
  /** Aktuelle Version (n); Format, Datum, Länge und Waveform oben gehören zu ihr. */
  version?: number;
  versionCount?: number;
  /** Wird ans Audio als ?v=<n> gehängt; fehlt bei Tracks mit nur der ersten Version. */
  audioVersion?: number;
  /** Alle Versionen, nur auf Einzelseiten (mit Waveform je Version). */
  versions?: WipVersionInfo[];
  /** Freigegebene Anhänge (nur auf Einzelseiten) */
  files?: { name: string; sizeBytes: number }[];
  /** Gesetzt auf /s/<token>: Audio und Download laufen über den persönlichen Link. */
  shareToken?: string;
  /** Gesetzt auf /t/<id>: Audio läuft über den Tape (nie Download). */
  tapeId?: string;
}

/** Antwort von GET /api/ids/stats. */
export interface OwnerStats {
  connected: boolean;
  tracks: Record<string, Stat>;
  shares: Record<string, Stat>;
  tapes?: Record<string, Stat>;
}

/** Angaben für die Verwaltung; geht nur an den angemeldeten Besitzer (ohne Waveform). */
export interface OwnerVersion {
  n: number;
  format: string;
  uploadedAt: string;
  note?: string;
  duration?: number;
  sizeBytes?: number;
}

export interface OwnerFile {
  name: string;
  sizeBytes: number;
  downloadable: boolean;
}

export interface OwnerTrack extends Omit<WipTrack, "waveform" | "version" | "versionCount" | "audioVersion" | "versions" | "spark" | "credits" | "markers" | "files"> {
  /** Alle Anhänge, auch nicht freigegebene */
  files: OwnerFile[];
  credits: Credit[];
  markers: Marker[];
  /** Alle Versionen, älteste zuerst; ohne Waveform und Pfade */
  versions: OwnerVersion[];
  /** n der aktuellen Version */
  current: number;
  /** n, unter der die nächste Version hochgeladen wird (nie wiederverwendet) */
  nextVersion: number;
  /** false = "nur per Link": erscheint in keiner Liste */
  listed: boolean;
  /** false = /stash/wip/<id> ist gesperrt, nur persönliche Links funktionieren */
  openLink: boolean;
  /** Tokens der persönlichen Links (Index; Details in ids/shares/<token>.json) */
  shares: string[];
}
