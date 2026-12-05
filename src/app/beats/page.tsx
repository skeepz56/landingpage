import type { Metadata } from "next";
import { BeatFilter } from "@/components/beat-filter";
import { PageHeading } from "@/components/page-heading";
import { siteConfig } from "@/config/site";
import { getBeats } from "@/lib/youtube";

const description = "Alle Beats von skeepz – direkt hören, auf YouTube öffnen.";

export const metadata: Metadata = {
  title: "Beats",
  description,
  alternates: { canonical: `${siteConfig.url}/beats` },
  openGraph: { title: "Beats · skeepz", description, url: `${siteConfig.url}/beats`, images: ["/opengraph-image"] },
};

export default async function BeatsPage() {
  const beats = await getBeats();
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <PageHeading title="Alle Beats">
        <p>Neue Uploads vom YouTube-Kanal erscheinen hier automatisch.</p>
        <p className="text-sm">„FREE“ steht so im Titel und ist keine vollständige Lizenzzusage.</p>
      </PageHeading>
      <h2 className="sr-only">Katalog</h2>
      <BeatFilter beats={beats} />
    </main>
  );
}
