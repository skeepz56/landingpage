import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: siteConfig.name,
    short_name: siteConfig.name,
    description: siteConfig.description,
    lang: siteConfig.lang,
    start_url: "/",
    display: "standalone",
    background_color: "#0e0c10",
    theme_color: "#0e0c10",
    icons: [{ src: "/icon", sizes: "512x512", type: "image/png" }],
  };
}
