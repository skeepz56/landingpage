/** RSS 2.0 für die neuesten Beats und öffentlichen Stash-Tracks. Reine Logik ohne Speicherzugriff (testbar). */

export interface FeedItem {
  title: string;
  /** absolute URL */
  link: string;
  /** ISO-Datum */
  date: string;
  description: string;
}

/** Escaped Text für XML-Inhalt und Attribute; entfernt Zeichen, die in XML 1.0 verboten sind. */
export function xml(value: string): string {
  return value
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

const rfc822 = (iso: string) => {
  const t = Date.parse(iso);
  return new Date(Number.isNaN(t) ? 0 : t).toUTCString();
};

export function buildFeed(opts: { title: string; description: string; siteUrl: string; selfUrl: string; language: string; items: FeedItem[] }): string {
  const items = [...opts.items]
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
    .map(
      (i) => `    <item>
      <title>${xml(i.title)}</title>
      <link>${xml(i.link)}</link>
      <guid isPermaLink="true">${xml(i.link)}</guid>
      <pubDate>${rfc822(i.date)}</pubDate>
      <description>${xml(i.description)}</description>
    </item>`,
    )
    .join("\n");
  const newest = opts.items.length ? rfc822(opts.items.reduce((a, b) => (Date.parse(b.date) > Date.parse(a.date) ? b : a)).date) : rfc822(new Date(0).toISOString());
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xml(opts.title)}</title>
    <link>${xml(opts.siteUrl)}</link>
    <description>${xml(opts.description)}</description>
    <language>${xml(opts.language)}</language>
    <lastBuildDate>${newest}</lastBuildDate>
    <atom:link href="${xml(opts.selfUrl)}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;
}
