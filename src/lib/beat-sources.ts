/** Beats aus YouTube-Daten bauen (RSS und Data API). Ohne Next-Abhängigkeiten. */
import { beatsAuswahl } from "@/content/beats-auswahl";
import { bpm as bpmFallback } from "@/content/bpm";
import { hasFreeHint } from "@/lib/beat-text";
import type { BeatMetaMap } from "@/lib/beat-meta";
import type { Beat } from "@/lib/types";

/** Ein Video, wie es von YouTube kommt. Die Dauer kennt nur die Data API. */
export interface Video {
  id: string;
  title: string;
  publishedAt: string;
  description?: string;
  seconds?: number;
}

const API = "https://www.googleapis.com/youtube/v3";
/**
 * Bewusst knapp: Shorts dürfen bis 3 Minuten lang sein, echte Beats sind aber oft 2–3 Minuten.
 * Längere Shorts ohne #shorts kommen in src/content/beats-auswahl.ts.
 */
const SHORT_SECONDS = 60;
const NOT_A_BEAT =
  /\b(?:remix(?:es|ed)?|edit|remake|decoded|tutorial|how to make|making of|(?:sample|loop|drum|midi|one[\s-]?shot)[\s-]*(?:pack|kit)s?)\b|\bout on all (?:major )?platforms\b/i;

export function isBeat(video: { id: string; title: string; description?: string; seconds?: number }): boolean {
  if (beatsAuswahl.ausgeschlossen.includes(video.id)) return false;
  if (video.seconds !== undefined && video.seconds <= SHORT_SECONDS) return false;
  if (/#shorts?\b/i.test(`${video.title} ${video.description ?? ""}`)) return false;
  return !NOT_A_BEAT.test(video.title);
}

function decodeXml(value: string): string {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function slugify(title: string, id: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return base || id.toLowerCase();
}

export function parseFeed(xml: string): Video[] {
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].flatMap(([, entry]) => {
    const id = entry.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/)?.[1];
    const title = entry.match(/<title>([\s\S]*?)<\/title>/)?.[1];
    const publishedAt = entry.match(/<published>([^<]+)<\/published>/)?.[1];
    if (!id || !title || !publishedAt) return [];
    const description = entry.match(/<media:description>([\s\S]*?)<\/media:description>/)?.[1];
    return [{ id, title: decodeXml(title.trim()), publishedAt, description: decodeXml(description ?? "") }];
  });
}

/** ISO-8601-Dauer der API ("PT2M31S") in Sekunden. */
export function parseDuration(value: string): number | undefined {
  const m = value.match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/);
  if (!m) return undefined;
  const [d, h, min, s] = m.slice(1).map((n) => Number(n ?? 0));
  return d * 86400 + h * 3600 + min * 60 + s;
}

type ApiList<T> = { items?: T[]; nextPageToken?: string };
type PlaylistItem = { contentDetails?: { videoId?: string } };
type ApiVideo = {
  id: string;
  snippet?: { title?: string; description?: string; publishedAt?: string };
  contentDetails?: { duration?: string };
};

/**
 * Alle öffentlichen Uploads des Kanals über die YouTube Data API v3.
 * Der Schlüssel geht nur als Header raus und taucht in keiner Fehlermeldung auf.
 */
export async function fetchUploads(apiKey: string, channelId: string, request: typeof fetch = fetch): Promise<Video[]> {
  async function get<T>(resource: string, params: Record<string, string>): Promise<ApiList<T>> {
    let res: Response;
    try {
      res = await request(`${API}/${resource}?${new URLSearchParams(params)}`, {
        headers: { "X-goog-api-key": apiKey },
        signal: AbortSignal.timeout(8000),
      });
    } catch (error) {
      // Nur die Fehlerart weitergeben: Meldungen zu ungültigen Headern enthalten den Wert.
      throw new Error(`YouTube-API ${resource}: ${error instanceof Error ? error.name : "Netzwerkfehler"}`);
    }
    if (!res.ok) throw new Error(`YouTube-API ${resource}: HTTP ${res.status}`);
    return res.json();
  }

  // Die Playlist aller Uploads hat die Kanal-ID mit "UU" statt "UC".
  const playlistId = channelId.replace(/^UC/, "UU");
  const ids = new Set<string>();
  let pageToken = "";
  for (let page = 0; page < 40; page++) {
    const list = await get<PlaylistItem>("playlistItems", {
      part: "contentDetails",
      playlistId,
      maxResults: "50",
      ...(pageToken ? { pageToken } : {}),
    });
    for (const item of list.items ?? []) {
      if (item.contentDetails?.videoId) ids.add(item.contentDetails.videoId);
    }
    pageToken = list.nextPageToken ?? "";
    if (!pageToken) break;
  }

  const all = [...ids];
  const videos: Video[] = [];
  for (let start = 0; start < all.length; start += 50) {
    const list = await get<ApiVideo>("videos", {
      part: "snippet,contentDetails",
      id: all.slice(start, start + 50).join(","),
    });
    for (const { id, snippet, contentDetails } of list.items ?? []) {
      if (!snippet?.title || !snippet.publishedAt) continue;
      videos.push({
        id,
        title: snippet.title,
        publishedAt: snippet.publishedAt,
        description: snippet.description,
        seconds: parseDuration(contentDetails?.duration ?? ""),
      });
    }
  }
  if (!videos.length) throw new Error("YouTube-API: keine Videos erhalten");
  return videos;
}

/**
 * Archiv + YouTube, gefiltert, neueste zuerst. Archiv-Einträge behalten Slug und lokales
 * Thumbnail, der Titel kommt von YouTube. Neue Slugs sind eindeutig: der ältere Upload
 * bekommt den kurzen, spätere gleichnamige zusätzlich die Video-ID.
 */
export function buildBeats(archive: Beat[], live: Video[], meta: BeatMetaMap = {}): Beat[] {
  const liveById = new Map(live.map((v) => [v.id, v]));
  const known = new Set(archive.map((b) => b.id));
  const taken = new Set(archive.map((b) => b.slug));

  const old = archive.flatMap((beat) => {
    const video = liveById.get(beat.id);
    const title = video?.title ?? beat.title;
    return isBeat({ ...video, id: beat.id, title }) ? [{ ...beat, title, ...(video?.seconds ? { seconds: video.seconds } : {}) }] : [];
  });

  const added = [...liveById.values()]
    .filter((v) => !known.has(v.id) && isBeat(v))
    .sort((a, b) => Date.parse(a.publishedAt) - Date.parse(b.publishedAt) || a.id.localeCompare(b.id))
    .map(({ id, title, publishedAt, seconds }): Beat => {
      const base = slugify(title, id);
      const slug = taken.has(base) ? `${base}-${id}` : base;
      taken.add(slug);
      return {
        id,
        slug,
        title,
        youtubeId: id,
        publishedAt,
        thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
        youtubeUrl: `https://www.youtube.com/watch?v=${id}`,
        free: false,
        ...(seconds ? { seconds } : {}),
      };
    });

  return applyBeatMeta(
    [...old, ...added]
      .map((beat) => ({ ...beat, free: hasFreeHint(beat.title), name: beatsAuswahl.namen[beat.id] }))
      .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)),
    meta,
  );
}

/**
 * Von Hand gepflegte Angaben auf die Beats legen. BPM: Eintrag im Upload-Bereich, sonst src/content/bpm.ts (0 = unbekannt).
 * Ohne Angabe bleibt das Feld ungesetzt, nichts wird erfunden.
 */
export function applyBeatMeta(beats: Beat[], meta: BeatMetaMap): Beat[] {
  return beats.map((beat) => {
    const entry = meta[beat.id];
    const bpm = entry?.bpm ?? (bpmFallback.videos[beat.id] || undefined);
    const next: Beat = { ...beat };
    if (bpm) next.bpm = bpm;
    if (entry?.key) next.musicalKey = entry.key;
    if (entry?.moods?.length) next.moods = entry.moods;
    if (entry?.series) next.series = entry.series;
    if (entry?.collaborators?.length) next.collaborators = entry.collaborators;
    return next;
  });
}

/** Stabile Adresse eines Beats: bleibt gleich, auch wenn sich der Titel (und damit der Slug) ändert. */
export const beatStablePath = (youtubeId: string) => `/beats/v/${youtubeId}`;

/**
 * Beat zu einem Slug. exact=false: nur über die am Ende angehängte Video-ID gefunden
 * (Slugs gleichnamiger Beats enden auf "-<videoId>"), der Aufrufer leitet auf den aktuellen Slug um.
 */
export function resolveSlug(beats: Beat[], slug: string): { beat: Beat; exact: boolean } | undefined {
  const exact = beats.find((b) => b.slug === slug);
  if (exact) return { beat: exact, exact: true };
  const id = slug.match(/-([\w-]{11})$/)?.[1];
  const byId = id ? beats.find((b) => b.youtubeId === id) : undefined;
  return byId ? { beat: byId, exact: false } : undefined;
}
