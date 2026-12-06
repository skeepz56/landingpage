/** Von Client und Server genutzt. */
export const MAX_UPLOAD_BYTES = 200 * 1024 * 1024;
export const WIP_PREFIX = "ids/wip";
export const SHARE_PREFIX = "ids/shares";
export const LABEL_MAX = 60;
export const TITLE_MAX = 200;
export const NOTES_MAX = 1000;
export const VERSION_NOTE_MAX = 200;
export const MAX_VERSION = 999;

export const AUDIO_TYPES = {
  mp3: "audio/mpeg",
  wav: "audio/wav",
  aiff: "audio/aiff",
  flac: "audio/flac",
  ogg: "audio/ogg",
  m4a: "audio/mp4",
} as const;

export type WipFormat = keyof typeof AUDIO_TYPES;

const ALIASES: Record<string, WipFormat> = { wave: "wav", aif: "aiff", oga: "ogg", mp4: "m4a" };

export function formatFromName(name: string): WipFormat | null {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (Object.hasOwn(AUDIO_TYPES, ext)) return ext as WipFormat;
  return Object.hasOwn(ALIASES, ext) ? ALIASES[ext] : null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export function isSlug(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

export function audioPathFor(slug: string, format: WipFormat): string {
  return `${WIP_PREFIX}/${slug}/audio.${format}`;
}

/**
 * Pfad einer Version. v1 liegt (auch bei Bestandstracks) direkt als audio.<ext> im Ordner,
 * alle weiteren unter v<n>/audio.<ext>.
 */
export function versionPathFor(slug: string, n: number, format: WipFormat): string {
  return n === 1 ? audioPathFor(slug, format) : `${WIP_PREFIX}/${slug}/v${n}/audio.${format}`;
}

/** Version und Format aus einem Upload-Pfad; null, wenn er nicht exakt dem Schema für diesen Slug entspricht. */
export function parseVersionPath(pathname: string): { slug: string; n: number; format: WipFormat } | null {
  const m = pathname.match(/^ids\/wip\/([^/]+)\/(?:v([1-9]\d{0,2})\/)?audio\.([a-z0-9]+)$/);
  if (!m || !isSlug(m[1])) return null;
  const n = m[2] ? Number(m[2]) : 1;
  const format = formatFromName(pathname);
  if (!format || n > MAX_VERSION || pathname !== versionPathFor(m[1], n, format) || (m[2] && n === 1)) return null;
  return { slug: m[1], n, format };
}

/** 128 Bit, base64url (22 Zeichen). */
const TOKEN = /^[A-Za-z0-9_-]{22}$/;

export function isToken(value: unknown): value is string {
  return typeof value === "string" && TOKEN.test(value);
}

/** Arbeitsstand eines Tracks; ohne Angabe gilt "arbeit". */
export const STATUSES = ["idee", "arbeit", "mix", "fertig", "released"] as const;
export type WipStatus = (typeof STATUSES)[number];
export const DEFAULT_STATUS: WipStatus = "arbeit";

export const isStatus = (value: unknown): value is WipStatus => typeof value === "string" && (STATUSES as readonly string[]).includes(value);

/** YouTube-Video-ID: genau 11 Zeichen. */
export const isVideoId = (value: unknown): value is string => typeof value === "string" && /^[A-Za-z0-9_-]{11}$/.test(value);

export const LYRICS_MAX = 5000;
export const CREDITS_MAX = 10;
export const CREDIT_FIELD_MAX = 60;
export const MARKERS_MAX = 20;
export const MARKER_LABEL_MAX = 40;
/** Größte erlaubte Marker-Zeit (24 h), unabhängig von der Länge des Tracks. */
export const MARKER_T_MAX = 86_400;

export interface Credit {
  rolle: string;
  name: string;
}

export interface Marker {
  /** Sekunden */
  t: number;
  label: string;
}

const isText = (v: unknown, max: number): v is string => typeof v === "string" && !!v.trim() && v.trim().length <= max;

function toCredit(v: unknown): Credit | null {
  const c = v as Partial<Credit> | null;
  return c && typeof c === "object" && isText(c.rolle, CREDIT_FIELD_MAX) && isText(c.name, CREDIT_FIELD_MAX)
    ? { rolle: c.rolle.trim(), name: c.name.trim() }
    : null;
}

function toMarker(v: unknown): Marker | null {
  const m = v as Partial<Marker> | null;
  return m && typeof m === "object" && typeof m.t === "number" && Number.isFinite(m.t) && m.t >= 0 && m.t <= MARKER_T_MAX && isText(m.label, MARKER_LABEL_MAX)
    ? { t: Math.round(m.t * 10) / 10, label: m.label.trim() }
    : null;
}

const byTime = (a: Marker, b: Marker) => a.t - b.t;

/** Strenge Prüfung für Eingaben: null bei falschem Typ, zu vielen oder ungültigen Einträgen. */
export function parseCredits(value: unknown): Credit[] | null {
  if (!Array.isArray(value) || value.length > CREDITS_MAX) return null;
  const out = value.map(toCredit);
  return out.every((c): c is Credit => !!c) ? out : null;
}

export function parseMarkers(value: unknown): Marker[] | null {
  if (!Array.isArray(value) || value.length > MARKERS_MAX) return null;
  const out = value.map(toMarker);
  return out.every((m): m is Marker => !!m) ? out.sort(byTime) : null;
}

/** Nachsichtig für gespeicherte Daten: Ungültiges wird verworfen, nie ein Fehler. */
export const readCredits = (value: unknown): Credit[] =>
  Array.isArray(value) ? value.map(toCredit).filter((c): c is Credit => !!c).slice(0, CREDITS_MAX) : [];

export const readMarkers = (value: unknown): Marker[] =>
  Array.isArray(value) ? value.map(toMarker).filter((m): m is Marker => !!m).slice(0, MARKERS_MAX).sort(byTime) : [];

/** "m:ss" oder "m:ss.s" bzw. reine Sekunden; null bei Unsinn. */
export function parseClock(text: string): number | null {
  const m = text.trim().match(/^(?:(\d{1,3}):)?(\d{1,2})(?:[.,](\d))?$/);
  if (!m) return null;
  const seconds = Number(m[2]);
  if (m[1] !== undefined && seconds > 59) return null;
  return Number(m[1] ?? 0) * 60 + seconds + (m[3] ? Number(m[3]) / 10 : 0);
}

/** Eingabefeld des Besitzers: eine Zeile je Eintrag. Credits "Rolle: Name", Marker "1:24 Drop". */
export const creditsToText = (credits: Credit[]) => credits.map((c) => `${c.rolle}: ${c.name}`).join("\n");

export const markersToText = (markers: Marker[]) =>
  markers.map((m) => `${Math.floor(m.t / 60)}:${String(Math.floor(m.t % 60)).padStart(2, "0")} ${m.label}`).join("\n");

const lines = (text: string) => text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

export function creditsFromText(text: string): Credit[] | null {
  const out: unknown[] = lines(text).map((line) => {
    const i = line.indexOf(":");
    return i < 0 ? null : { rolle: line.slice(0, i), name: line.slice(i + 1) };
  });
  return parseCredits(out);
}

export function markersFromText(text: string): Marker[] | null {
  const out: unknown[] = lines(text).map((line) => {
    const m = line.match(/^(\S+)\s+(.+)$/);
    const t = m ? parseClock(m[1]) : null;
    return m && t !== null ? { t, label: m[2] } : null;
  });
  return parseMarkers(out);
}

/**
 * Anhänge eines Tracks (Master, Stems-ZIP …) liegen unter ids/wip/<slug>/files/<name>.
 * Namen sind streng: ASCII, keine Pfadtrenner, keine "..", nur diese Endungen.
 */
export const FILE_MAX_BYTES = 500 * 1024 * 1024;
export const FILES_MAX = 10;
export const FILE_NAME_MAX = 100;
export const FILE_TYPES = {
  wav: "audio/wav",
  mp3: "audio/mpeg",
  flac: "audio/flac",
  aiff: "audio/aiff",
  zip: "application/zip",
} as const;
export type FileExt = keyof typeof FILE_TYPES;

const FILE_ALIASES: Record<string, FileExt> = { wave: "wav", aif: "aiff" };
const FILE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

export const fileExtOf = (name: string): FileExt | null => {
  const ext = name.includes(".") ? name.split(".").pop()!.toLowerCase() : "";
  return Object.hasOwn(FILE_TYPES, ext) ? (ext as FileExt) : null;
};

/** Gültiger gespeicherter Dateiname (exakt, ohne Umformen). */
export function isFileName(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length <= FILE_NAME_MAX &&
    FILE_NAME.test(value) &&
    !value.includes("..") &&
    /\.(wav|mp3|flac|aiff|zip)$/.test(value)
  );
}

/**
 * Macht aus einem Dateinamen des Browsers einen sicheren: Umlaute ersetzt, Sonderzeichen zu "_", Endung klein.
 * null, wenn die Endung nicht erlaubt ist oder nichts übrig bleibt.
 */
export function sanitizeFileName(original: string): string | null {
  const base = original.split(/[\\/]/).pop() ?? "";
  const dot = base.lastIndexOf(".");
  if (dot < 1) return null;
  const rawExt = base.slice(dot + 1).toLowerCase();
  const ext = Object.hasOwn(FILE_TYPES, rawExt) ? (rawExt as FileExt) : FILE_ALIASES[rawExt];
  if (!ext) return null;
  const stem = base
    .slice(0, dot)
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/Ä/g, "Ae").replace(/Ö/g, "Oe").replace(/Ü/g, "Ue").replace(/ß/g, "ss")
    .replace(/[^A-Za-z0-9._-]+/g, "_")
    .replace(/\.{2,}/g, ".")
    .replace(/^[^A-Za-z0-9]+/, "")
    .slice(0, FILE_NAME_MAX - ext.length - 1);
  const name = `${stem.replace(/[._-]+$/, "")}.${ext}`;
  return stem.replace(/[._-]+$/, "") && isFileName(name) ? name : null;
}

export const filePathFor = (slug: string, name: string) => `${WIP_PREFIX}/${slug}/files/${name}`;

/** Slug und Name aus einem Upload-Pfad für Anhänge; null, wenn er nicht exakt dem Schema entspricht. */
export function parseFilePath(pathname: string): { slug: string; name: string; ext: FileExt } | null {
  const m = pathname.match(/^ids\/wip\/([^/]+)\/files\/([^/]+)$/);
  if (!m || !isSlug(m[1]) || !isFileName(m[2])) return null;
  const ext = fileExtOf(m[2]);
  return ext ? { slug: m[1], name: m[2], ext } : null;
}

/** Größe für die Anzeige, z. B. "12,4 MB". */
export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1).replace(".", ",")} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2).replace(".", ",")} GB`;
}
