import { cacheLife, cacheTag } from "next/cache";
import { beats as archive } from "@/data/beats";
import { siteConfig } from "@/config/site";
import type { Beat } from "@/lib/types";

const FEED_URL = `https://www.youtube.com/feeds/videos.xml?channel_id=${siteConfig.youtubeChannelId}`;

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

export function parseFeed(xml: string): Beat[] {
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].flatMap(([, entry]) => {
    const id = entry.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/)?.[1];
    const rawTitle = entry.match(/<title>([\s\S]*?)<\/title>/)?.[1];
    const publishedAt = entry.match(/<published>([^<]+)<\/published>/)?.[1];
    if (!id || !rawTitle || !publishedAt) return [];
    const title = decodeXml(rawTitle.trim());
    return [
      {
        id,
        slug: slugify(title, id),
        title,
        youtubeId: id,
        publishedAt,
        thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
        youtubeUrl: `https://www.youtube.com/watch?v=${id}`,
        free: /\bfree\b/i.test(title),
      },
    ];
  });
}

/** Archiv-Einträge behalten Slug + lokales Thumbnail, Titel kommt aus dem Feed. Neueste zuerst. */
export function mergeBeats(known: Beat[], live: Beat[]): Beat[] {
  const byId = new Map(known.map((b) => [b.id, b]));
  for (const beat of live) {
    const old = byId.get(beat.id);
    byId.set(beat.id, old ? { ...old, title: beat.title, free: beat.free } : beat);
  }
  return [...byId.values()].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}

/**
 * Alle Beats: Archiv im Repo + YouTube-RSS (liefert nur die neuesten 15).
 * Stündlich neu geladen; fällt der Feed aus, bleibt das Archiv sichtbar.
 */
export async function getBeats(): Promise<Beat[]> {
  "use cache";
  cacheTag("beats");
  try {
    const res = await fetch(FEED_URL, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`Feed ${res.status}`);
    const live = parseFeed(await res.text());
    cacheLife("hours");
    return mergeBeats(archive, live);
  } catch (error) {
    console.error("YouTube-Feed nicht erreichbar", error);
    cacheLife("minutes");
    return mergeBeats(archive, []);
  }
}
