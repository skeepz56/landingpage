import type { Stat } from "@/lib/stats-marks";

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
  bpm?: number;
  musicalKey?: string;
}

/** Vorberechnete Waveform je Abschnitt (0–255): peak = Außenform, rms = innerer Kern (siehe lib/waveform). */
export interface WaveformData {
  peak: number[];
  rms: number[];
}

/** WIP-Track, wie er an den Browser geht (ohne Speicherpfade oder Secrets). */
export interface WipTrack {
  slug: string;
  title: string;
  format: string;
  uploadedAt: string;
  download: boolean;
  notes?: string;
  duration?: number;
  waveform?: WaveformData;
  /** Gesetzt auf /s/<token>: Audio und Download laufen über den persönlichen Link. */
  shareToken?: string;
}

/** Antwort von GET /api/ids/stats. */
export interface OwnerStats {
  connected: boolean;
  tracks: Record<string, Stat>;
  shares: Record<string, Stat>;
}

/** Angaben für die Verwaltung; geht nur an den angemeldeten Besitzer (ohne Waveform). */
export interface OwnerTrack extends Omit<WipTrack, "waveform"> {
  /** false = "nur per Link": erscheint in keiner Liste */
  listed: boolean;
  /** false = /stash/wip/<id> ist gesperrt, nur persönliche Links funktionieren */
  openLink: boolean;
  /** Tokens der persönlichen Links (Index; Details in ids/shares/<token>.json) */
  shares: string[];
}
