import { describe, expect, it } from "vitest";
import { buildFeed, xml } from "@/lib/feed";

describe("xml", () => {
  it("escaped Sonderzeichen und entfernt Steuerzeichen", () => {
    expect(xml(`A & B <c> "d" 'e'`)).toBe("A &amp; B &lt;c&gt; &quot;d&quot; &apos;e&apos;");
    expect(xml("a\u0000b\u000Bc")).toBe("abc");
    expect(xml("Ümläut ✓")).toBe("Ümläut ✓");
  });
});

describe("buildFeed", () => {
  const feed = buildFeed({
    title: "T & Co",
    description: "d",
    siteUrl: "https://skpz.de",
    selfUrl: "https://skpz.de/feed.xml",
    language: "de",
    items: [
      { title: "Alt <1>", link: "https://skpz.de/a?x=1&y=2", date: "2024-01-01T00:00:00Z", description: "x" },
      { title: "Neu", link: "https://skpz.de/b", date: "2025-06-01T12:00:00Z", description: "y" },
    ],
  });
  it("ist RSS 2.0, neueste zuerst, korrekt escaped", () => {
    expect(feed.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(feed).toContain('<rss version="2.0"');
    expect(feed.indexOf("<title>Neu</title>")).toBeLessThan(feed.indexOf("Alt &lt;1&gt;"));
    expect(feed).toContain("<title>T &amp; Co</title>");
    expect(feed).toContain("https://skpz.de/a?x=1&amp;y=2");
    expect(feed).toContain("<pubDate>Sun, 01 Jun 2025 12:00:00 GMT</pubDate>");
  });
  it("auch ohne Einträge gültig", () => {
    const empty = buildFeed({ title: "t", description: "d", siteUrl: "https://a", selfUrl: "https://a/f", language: "de", items: [] });
    expect(empty).toContain("</channel>");
    expect(empty).not.toContain("<item>");
  });
});
