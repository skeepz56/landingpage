import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // WIP-Seite niemals indexieren
        disallow: ["/ids", "/ids/"],
      },
    ],
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}
