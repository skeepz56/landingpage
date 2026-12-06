import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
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
      {
        source: "/:path*",
        headers: [
          // Nur Einbettung verbieten; keine weitere CSP.
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
      { source: "/stash/:path*", headers: [{ key: "Referrer-Policy", value: "no-referrer" }] },
      { source: "/s/:path*", headers: [{ key: "Referrer-Policy", value: "no-referrer" }] },
      { source: "/s/:path*", headers: noindex },
      { source: "/t/:path*", headers: [{ key: "Referrer-Policy", value: "no-referrer" }] },
      { source: "/t/:path*", headers: noindex },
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
