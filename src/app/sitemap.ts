import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { getBeats } from "@/lib/youtube";

// /ids bewusst NICHT in der Sitemap.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const beats = await getBeats();
  return [
    { url: siteConfig.url, changeFrequency: "weekly", priority: 1 },
    { url: `${siteConfig.url}/beats`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${siteConfig.url}/kontakt`, priority: 0.5 },
    { url: `${siteConfig.url}/impressum`, priority: 0.2 },
    { url: `${siteConfig.url}/datenschutz`, priority: 0.2 },
    ...beats.map((b) => ({
      url: `${siteConfig.url}/beats/${b.slug}`,
      lastModified: new Date(b.publishedAt),
      priority: 0.7,
    })),
  ];
}
