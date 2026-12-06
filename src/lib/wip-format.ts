/** Von Client und Server genutzt. */
export const MAX_UPLOAD_BYTES = 200 * 1024 * 1024;
export const WIP_PREFIX = "ids/wip";
export const SHARE_PREFIX = "ids/shares";
export const LABEL_MAX = 60;
export const TITLE_MAX = 200;
export const NOTES_MAX = 1000;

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

/** 128 Bit, base64url (22 Zeichen). */
const TOKEN = /^[A-Za-z0-9_-]{22}$/;

export function isToken(value: unknown): value is string {
  return typeof value === "string" && TOKEN.test(value);
}
