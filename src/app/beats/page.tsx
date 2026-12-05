import { beats } from "@/data/beats";
import { BeatFilter } from "@/components/beat-filter";
import { EmptyState } from "@/components/empty-state";
import { PageHeading } from "@/components/page-heading";
import { siteConfig } from "@/config/site";

export const metadata = {
  title: "Beats",
  description: "Alle Beats von skeepz – direkt hören, auf YouTube öffnen.",
  alternates: { canonical: `${siteConfig.url}/beats` },
  openGraph: { type: "website", locale: "de_DE", siteName: siteConfig.name, title: "Beats · skeepz", description: "Alle Beats von skeepz – direkt hören, auf YouTube öffnen.", url: `${siteConfig.url}/beats` },
  twitter: { card: "summary", title: "Beats · skeepz", description: "Alle Beats von skeepz." },
};

export default function BeatsPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
      <PageHeading eyebrow={`${beats.length} Tracks · YouTube`} title="Alle Beats.">
        <p>
          Fertige Beats von {siteConfig.name}. Direkt hören oder{" "}
          <a
            href={siteConfig.youtubeChannelUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent hover:underline"
          >
            auf YouTube öffnen
          </a>
          .
        </p>
        <p className="text-sm">
          „FREE“ im Titel = so gekennzeichnet; finale Lizenzbedingungen werden geklärt.
        </p>
      </PageHeading>

      <h2 className="sr-only">Beat-Katalog</h2>
      {beats.length === 0 ? (
        <EmptyState
          title="Noch keine Beats"
          description="Sobald neue Beats auf YouTube sind, erscheinen sie hier."
        />
      ) : (
        <BeatFilter beats={beats} />
      )}
    </main>
  );
}
