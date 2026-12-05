import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { beats } from "@/data/beats";

// /ids bewusst NICHT in der Sitemap (unlisted).

export default function sitemap(): MetadataRoute.Sitemap {
  
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: siteConfig.url, changeFrequency: "weekly", priority: 1 },
    { url: `${siteConfig.url}/beats`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${siteConfig.url}/kontakt`, priority: 0.5 },
    { url: `${siteConfig.url}/impressum`, priority: 0.2 },
    { url: `${siteConfig.url}/datenschutz`, priority: 0.2 },
  ];
  const beatRoutes: MetadataRoute.Sitemap = beats.map((b) => ({
    url: `${siteConfig.url}/beats/${b.slug}`,
    lastModified: new Date(b.publishedAt),
    priority: 0.7,
  }));
  return [...staticRoutes, ...beatRoutes];
}
