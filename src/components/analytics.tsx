"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

/** Private WIP-Links (/stash und alles darunter) dürfen nie in der Statistik landen. */
export function ohneWip(event: BeforeSendEvent): BeforeSendEvent | null {
  const { pathname } = new URL(event.url, "http://localhost");
  return pathname === "/stash" || pathname.startsWith("/stash/") ? null : event;
}

export function SiteAnalytics() {
  return <Analytics beforeSend={ohneWip} />;
}
