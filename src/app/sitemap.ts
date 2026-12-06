import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { getBeats } from "@/lib/youtube";
import { collabGroups, seriesGroups } from "@/lib/groups";
import { wrappedYears } from "@/lib/catalog-stats";
import { hasAboutContent } from "@/content/about";

// /stash bewusst NICHT in der Sitemap.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const beats = await getBeats();
  return [
    { url: siteConfig.url, changeFrequency: "weekly", priority: 1 },
    { url: `${siteConfig.url}/beats`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${siteConfig.url}/story`, changeFrequency: "monthly", priority: 0.6 },
    ...(hasAboutContent() ? [{ url: `${siteConfig.url}/about`, priority: 0.5 }] : []),
    ...wrappedYears(beats).map((y) => ({ url: `${siteConfig.url}/wrapped/${y}`, priority: 0.4 })),
    { url: `${siteConfig.url}/datenschutz`, priority: 0.2 },
    ...seriesGroups(beats).map((g) => ({ url: `${siteConfig.url}/beats/serie/${g.slug}`, priority: 0.5 })),
    ...collabGroups(beats).map((g) => ({ url: `${siteConfig.url}/collabs/${g.slug}`, priority: 0.5 })),
    ...beats.map((b) => ({
      url: `${siteConfig.url}/beats/${b.slug}`,
      lastModified: new Date(b.publishedAt),
      priority: 0.7,
    })),
  ];
}
