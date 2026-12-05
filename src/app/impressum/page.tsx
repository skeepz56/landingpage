import { siteConfig } from "@/config/site";
import { PageHeading } from "@/components/page-heading";

export const metadata = { title: "Impressum", alternates: { canonical: `${siteConfig.url}/impressum` } };

export default function ImpressumPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-14 sm:px-6 lg:px-8">
      <PageHeading eyebrow="Rechtliches" title="Impressum." />

      <div className="card space-y-4 p-6 text-muted">
        <p className="rounded-xl border border-dashed border-line p-4 text-sm">
          <strong className="text-ink">[NEEDS INPUT]</strong> – rechtliche Angaben noch zu ergänzen.
          Nichts erfunden; bitte vor Live-Gang einfügen (Anbieterkennzeichnung, Anschrift, Kontakt,
          Verantwortlich für Inhalte).
        </p>
        <h2 className="font-display text-lg font-bold text-ink">Anbieter</h2>
        <p>skeepz · [NEEDS INPUT: Name + Anschrift] · [NEEDS INPUT: E-Mail]</p>
        <h2 className="font-display text-lg font-bold text-ink">Hinweis</h2>
        <p className="text-sm">
          Keine Rechtsberatung. Pflichtangaben (z. B. Impressumspflicht in Deutschland) bitte mit
          einem Anwalt prüfen.
        </p>
      </div>
    </main>
  );
}
