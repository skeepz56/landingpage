import { connection } from "next/server";
import { siteConfig } from "@/config/site";
import { texte } from "@/content/texte";
import { buildFeed, type FeedItem } from "@/lib/feed";
import { listPublicWip } from "@/lib/ids-storage";
import { beatName } from "@/lib/beat-text";
import { getBeats } from "@/lib/youtube";

const LIMIT = 20;

/** RSS: neueste Beats (Detailseiten) und öffentliche Stash-Tracks (sichtbar und mit offenem Link). */
export async function GET() {
  // Nie beim Build einbacken: ohne Speicherzugriff zur Bauzeit würde der Stash-Teil fehlen.
  await connection();
  const items: FeedItem[] = [];

  const beats = await getBeats().catch(() => []);
  for (const beat of beats.slice(0, LIMIT)) {
    items.push({
      title: beatName(beat).name,
      link: `${siteConfig.url}/beats/${beat.slug}`,
      date: beat.publishedAt,
      description: `${beat.title} – Beat von ${siteConfig.name}.`,
    });
  }

  // Stash nur, was jeder sehen darf; ohne Speicher oder bei Fehlern bleibt der Feed trotzdem gültig.
  const wip = await listPublicWip().catch(() => []);
  for (const meta of wip.slice(0, LIMIT)) {
    items.push({
      title: meta.title,
      link: `${siteConfig.url}/stash/wip/${meta.slug}`,
      date: meta.uploadedAt,
      description: `${texte.stash.metaEinzel}`,
    });
  }

  const body = buildFeed({
    title: `${siteConfig.name} · Beats`,
    description: texte.beschreibung,
    siteUrl: siteConfig.url,
    selfUrl: `${siteConfig.url}/feed.xml`,
    language: siteConfig.lang,
    items: items.sort((a, b) => Date.parse(b.date) - Date.parse(a.date)).slice(0, LIMIT * 2),
  });

  return new Response(body, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=600, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
