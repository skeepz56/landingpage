import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Thumbnails neuer Beats; ausgeliefert über den eigenen Bild-Server.
    remotePatterns: [{ protocol: "https", hostname: "i.ytimg.com", pathname: "/vi/**" }],
  },
  async redirects() {
    return [
      { source: "/ids/wip", destination: "/stash", permanent: true },
      { source: "/ids/:path*", destination: "/stash/:path*", permanent: true },
      { source: "/ids", destination: "/stash", permanent: true },
      { source: "/kontakt", destination: "/", permanent: false },
      { source: "/impressum", destination: "/", permanent: false },
    ];
  },
  async headers() {
    const noindex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
    return [
      { source: "/stash", headers: noindex },
      { source: "/stash/:path*", headers: noindex },
      { source: "/ids", headers: noindex },
      { source: "/ids/:path*", headers: noindex },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
