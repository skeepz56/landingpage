import { siteConfig } from "@/config/site";
import { PageHeading } from "@/components/page-heading";

export const metadata = { title: "Kontakt", description: "Kontakt für Beats, Lizenz und Kollaboration.", alternates: { canonical: `${siteConfig.url}/kontakt` } };

export default function KontaktPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-14 sm:px-6 lg:px-8">
      <PageHeading eyebrow="Kontakt" title="Schreib kurz, wofür.">
        <p>
          Film/TV, Label, Kollaboration oder Lizenz? Sag kurz, was du vorhast. Finale
          Lizenzbedingungen werden direkt geklärt.
        </p>
      </PageHeading>

      <div className="card space-y-4 p-6">
        {siteConfig.contactEmail ? (
          <p className="text-sm">
            E-Mail:{" "}
            <a href={`mailto:${siteConfig.contactEmail}`} className="font-semibold text-accent hover:underline">
              {siteConfig.contactEmail}
            </a>
          </p>
        ) : (
          <p className="rounded-xl border border-dashed border-line p-4 text-sm text-muted">
            <strong className="text-ink">[NEEDS INPUT]</strong> – Kontakt-E-Mail noch nicht hinterlegt
            (<code>siteConfig.contactEmail</code>). Bis dahin erreichbar über{" "}
            <a href={siteConfig.youtubeChannelUrl} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
              YouTube @Skeepz
            </a>. Kein Kontaktformular aktiv (kein Backend); keine Daten werden gespeichert.
          </p>
        )}
      </div>

      <p className="meta mt-6">
        Kein eigenes Formular → keine Verarbeitung personenbezogener Daten auf dieser Seite durch uns.
      </p>
    </main>
  );
}
