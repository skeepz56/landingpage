import { siteConfig } from "@/config/site";
import { PageHeading } from "@/components/page-heading";
import { ExternalIcon } from "@/components/icons";

export const metadata = {
  title: "Kontakt",
  description: "Kontakt für Beats, Lizenz und Kollaboration.",
  alternates: { canonical: `${siteConfig.url}/kontakt` },
};

export default function KontaktPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
      <PageHeading title="Schreib kurz, wofür">
        <p>Film, Label, Kollaboration oder Lizenz: Sag kurz, was du vorhast.</p>
      </PageHeading>
      <div className="flex flex-wrap gap-3">
        {siteConfig.contactEmail ? (
          <a href={`mailto:${siteConfig.contactEmail}`} className="btn btn-lime">
            {siteConfig.contactEmail}
          </a>
        ) : null}
        <a href={siteConfig.youtubeChannelUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
          YouTube @Skeepz <ExternalIcon />
        </a>
      </div>
      {siteConfig.contactEmail ? null : (
        <p className="mt-4 text-muted">Eine E-Mail-Adresse folgt. Bis dahin erreichst du mich über YouTube.</p>
      )}
    </main>
  );
}
