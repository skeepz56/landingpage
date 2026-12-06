import { cacheLife, cacheTag } from "next/cache";
import { beats as archive } from "@/data/beats";
import { siteConfig } from "@/config/site";
import { buildBeats, fetchUploads, parseFeed, type Video } from "@/lib/beat-sources";
import { readBeatsCache, writeBeatsCache } from "@/lib/beats-cache";
import type { Beat } from "@/lib/types";

const FEED_URL = `https://www.youtube.com/feeds/videos.xml?channel_id=${siteConfig.youtubeChannelId}`;

async function fetchFeed(): Promise<Video[]> {
  const res = await fetch(FEED_URL, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Feed ${res.status}`);
  return parseFeed(await res.text());
}

/**
 * Alle Beats, stündlich neu geladen.
 * Mit YOUTUBE_API_KEY: sämtliche Uploads des Kanals über die YouTube Data API.
 * Bei API-Fehlern: zuerst das zuletzt gespeicherte API-Ergebnis (Blob `site/beats-cache.json`).
 * Ohne Schlüssel oder ohne Cache: Archiv im Repo + RSS (nur die neuesten 15);
 * fällt auch der Feed aus, bleibt das Archiv sichtbar.
 */
export async function getBeats(): Promise<Beat[]> {
  "use cache";
  cacheTag("beats");
  // Nur auf dem Server gelesen; nie als Argument übergeben (sonst Teil des Cache-Schlüssels).
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  let apiFailed = false;
  if (apiKey) {
    try {
      const videos = await fetchUploads(apiKey, siteConfig.youtubeChannelId);
      const result = buildBeats(archive, videos);
      await writeBeatsCache(result);
      cacheLife("hours");
      return result;
    } catch (error) {
      apiFailed = true;
      console.error("YouTube-API fehlgeschlagen", error instanceof Error ? error.message : "");
      // Zuerst das letzte erfolgreiche API-Ergebnis, erst dann Archiv + RSS.
      const cached = await readBeatsCache();
      if (cached) {
        cacheLife("minutes");
        return cached;
      }
    }
  }
  try {
    const videos = await fetchFeed();
    // Nach einem API-Fehler bald erneut versuchen.
    if (apiFailed) cacheLife("minutes");
    else cacheLife("hours");
    return buildBeats(archive, videos);
  } catch (error) {
    console.error("YouTube-Feed nicht erreichbar", error);
    cacheLife("minutes");
    return buildBeats(archive, []);
  }
}
