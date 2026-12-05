/** Fertiger Beat / Track, der auf YouTube liegt. Nur verifizierbare Felder. */
export interface Beat {
  /** interne ID (= YouTube videoId im Snapshot) */
  id: string;
  /** URL-sicherer Slug für /beats/[slug] */
  slug: string;
  /** Original-Titel aus dem YouTube-Feed */
  title: string;
  /** YouTube videoId */
  youtubeId: string;
  /** ISO-Datum der Veröffentlichung (aus Feed) */
  publishedAt: string;
  /** YouTube-Thumbnail */
  thumbnail: string;
  /** öffentlicher YouTube-Link */
  youtubeUrl: string;
  /** Titel enthält "FREE" – keine Lizenz-Zusage, nur Hinweis aus dem Titel */
  free: boolean;
  /** optional: Genre, BPM, Key, Mood – nur wenn verifizierbar gepflegt */
  genre?: string;
  bpm?: number;
  musicalKey?: string;
  /** true => prominent platziert */
  featured?: boolean;
}

/** Unfertiger Track auf der IDs-/"Work in Progress"-Seite. */
export interface UnfinishedTrack {
  id: string;
  /** unerratbarer Slug für /ids/[slug] */
  slug: string;
  title: string;
  /** direkte Audio-URL (Object Storage / CDN) oder /public-Pfad */
  fileUrl: string;
  format: "mp3" | "wav" | "aiff" | "flac" | "ogg" | "m4a" | "other";
  /** MIME-Type, falls bekannt */
  mimeType?: string;
  sizeBytes?: number;
  durationSeconds?: number;
  bpm?: number;
  musicalKey?: string;
  version?: string;
  notes?: string;
  uploadedAt: string;
  /** standardmäßig "unlisted": nur über direkten Link erreichbar */
  visibility: "unlisted";
  /** Download anbieten? */
  download: boolean;
}
