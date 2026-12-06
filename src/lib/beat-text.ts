/** YouTube-Titel für die Anzeige zerlegen: Beat-Name groß, Rest klein. */
import { beatsAuswahl } from "@/content/beats-auswahl";

type Parts = {
  name: string;
  rest: string;
  /** false: Der Titel nennt keinen Namen, `name` ist ein gekürzter Titel. */
  found: boolean;
};

/** "FREE", "FREE FOR PROFIT" usw. in Klammern, Strichen, Sternen oder Anführungszeichen. "FREE FALL" bleibt. */
const FREE_TAG =
  /[[(|*"“”'~{-]\s*free(?:\s*(?:for|4)\s*(?:non[- ]?)?profit(?:\s+use)?)?(?:\s+(?:dl|download))?\s*[\])|*"“”'~}-]/gi;
const FREE_PHRASE = /\bfree\s+(?:for|4)\s+(?:non[- ]?)?profit(?:\s+use)?\b/gi;
const PROD_TAG = /[[(]\s*prod(?:uced\b|\b)[^\])]*[\])]?|\bprod(?:uced\s+by\b|\.)[^|()[\]]*/gi;
const OFFICIAL_TAG = /[[(]\s*official[^\])]*[\])]/gi;

/** Wörter, die eine Beschreibung verraten, keinen Namen. */
const DESCRIPTOR =
  /(?:type\s*beat|\b(?:type|beats?|instrumental|trap|drill|hip\s?hop|rap|boom\s?bap|bpm|prod|profit|official|audio|video|lyrics?|remix|freestyle)\b|\s[x×]\s|^\d|\bft\.?\s|\bfeat\b)/i;
const MOOD = new Set(
  "dark hard sad melodic guitar piano chill emotional aggressive bouncy hype ambient wavy lofi lo-fi plugg pluggnb rage uplifting energetic melancholic nostalgic laidback deep".split(" "),
);
/** Großgeschriebene Wörter, die ohne Markierung nie der Name sind. */
const CAPS_STOP = new Set(
  "free beat type trap drill bpm prod new hard dark sad rap edm uk ny la usa ft feat official audio video instrumental out now hd hq mp3 wav for profit minor major remix".split(" "),
);

const squash = (s: string) => s.replace(/\s+/g, " ").trim();

const withoutTags = (title: string) => squash(title.replace(FREE_TAG, " ").replace(FREE_PHRASE, " "));

function isPlainName(text: string): boolean {
  const words = text.toLowerCase().split(/\s+/);
  if (text.length < 2 || text.length > 30 || words.length > 4 || !/\p{L}/u.test(text)) return false;
  if (DESCRIPTOR.test(text) || /^[a-g][#b]?\s*(?:min|maj|minor|major)$/i.test(text)) return false;
  return !(words.length > 1 && words.every((w) => MOOD.has(w)));
}

/** Name in Anführungszeichen. Apostrophe in Wörtern ("Don't", "Lil' Uzi") zählen nicht. */
function quoted(title: string): string | undefined {
  const patterns = [
    /["“”„]([^"“”„]{2,40})["“”]/gu,
    /(?<![\p{L}\p{N}])['‘’](?![\s'‘’])((?:[^'‘’]|['’](?=\p{L})){2,40}?)(?<!\s)['’](?![\p{L}\p{N}])/gu,
  ];
  for (const pattern of patterns) {
    for (const match of title.matchAll(pattern)) {
      const name = match[1].trim();
      const after = title.slice(match.index + match[0].length);
      // "Gunna" Type Beat: das ist der Artist, nicht der Name.
      if (name.length < 2 || /^\s*type\s*beat/i.test(after)) continue;
      return name;
    }
  }
}

/** -RAGE-, -TEMPEST- */
function dashed(title: string): string | undefined {
  for (const match of title.matchAll(/(?<![^\s|\])])-\s?([^\s|-](?:[^|-]*[^\s|-])?)-(?![^\s|[(])/g)) {
    if (isPlainName(match[1])) return match[1];
  }
}

/** | Aquarius | */
function piped(title: string): string | undefined {
  return title
    .split("|")
    .slice(1, -1)
    .map((s) => s.trim())
    .find(isPlainName);
}

/** "Skeepz - Nebula", "Bremmy - Gambling (prod. Skeepz) [Official Audio]" */
function afterArtist(title: string): string | undefined {
  const plain = squash(title.replace(PROD_TAG, " ").replace(OFFICIAL_TAG, " "));
  const match = plain.match(/^([^-–—|[\]()]{2,30}?)\s+[-–—]\s+([^-–—|[\]()]{2,40}?)\s*(?:$|[|[(])/);
  if (match && !DESCRIPTOR.test(match[1]) && isPlainName(match[2])) return match[2];
}

/** Unmarkiert, aber durchgehend groß hinter "type beat": "... typebeat LEGENDARY (prod. X)" */
function capsAfterTypeBeat(title: string): string | undefined {
  const plain = title.replace(PROD_TAG, " | ").replace(OFFICIAL_TAG, " | ");
  const after = plain.split(/type[\s-]*beat\b/i)[1];
  const part = after?.replace(/^[\s:–—-]+/, "").split(/[|()[\]]|\s[-–—]\s/)[0].trim();
  const words = part?.split(/\s+/) ?? [];
  if (!part || words.length > 4) return;
  const caps = words.every((w) => /^\p{Lu}[\p{Lu}'’!?.]+$/u.test(w) && !CAPS_STOP.has(w.toLowerCase()));
  if (caps && part.length >= 3) return part;
}

/** Ohne Namen: erster Abschnitt des Titels ohne FREE- und Prod-Angaben. */
function shortened(title: string): string {
  const plain = withoutTags(title)
    .replace(PROD_TAG, " | ")
    .replace(OFFICIAL_TAG, " ")
    .replace(/^\s*free\b(?=.*type\s*beat)/i, " ");
  const first = plain
    .split("|")
    .map((s) => squash(s).replace(/^[\s·:–—*-]+|[\s·:–—*-]+$/g, ""))
    .find((s) => /\p{L}/u.test(s));
  if (!first) return squash(title);
  return first.length <= 60 ? first : `${first.slice(0, 60).replace(/\s+\S*$/, "")} …`;
}

export function splitTitle(title: string): Parts {
  const tagless = withoutTags(title);
  const name = quoted(tagless) ?? dashed(tagless) ?? piped(tagless) ?? afterArtist(tagless) ?? capsAfterTypeBeat(tagless);
  if (!name) return { name: shortened(title), rest: "", found: false };

  // Rest = Titel ohne den Namen samt seiner Markierung.
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const marked = new RegExp(
    `(?:["“”„'‘’]\\s*${escaped}\\s*["“”'’]|(?<![^\\s|\\])])-\\s?${escaped}-|(?:[-–—]\\s+)?(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}]))`,
    "u",
  );
  const rest = withoutTags(tagless.replace(marked, " "))
    .replace(/\s*\|[\s|]*/g, " · ")
    .replace(/\s+/g, " ")
    .replace(/^[\s·–—-]+|[\s·–—-]+$/g, "");
  return { name, rest, found: true };
}

/** Anzeige eines Beats; ein Name aus src/content/beats-auswahl.ts hat Vorrang. */
export function beatName(beat: { title: string; name?: string }): { name: string; rest: string } {
  const parts = splitTitle(beat.title);
  const fix = (name: string) =>
    Object.entries(beatsAuswahl.korrekturen).find(([wrong]) => wrong.toLowerCase() === name.toLowerCase())?.[1] ?? name;
  if (!beat.name) return { ...parts, name: fix(parts.name) };
  return { name: fix(beat.name), rest: parts.found ? parts.rest : parts.name };
}

/** Steht "FREE" als Hinweis im Titel? Ein Name wie "FREE FALL" zählt nicht. */
export function hasFreeHint(title: string): boolean {
  const { name, found } = splitTitle(title);
  return /\bfree\b/i.test(found ? title.replace(name, " ") : title);
}

export function formatBeatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleDateString("de-DE", { year: "numeric", month: "short", timeZone: "Europe/Berlin" });
}

export function beatYear(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("de-DE", { year: "numeric", timeZone: "Europe/Berlin" });
}
