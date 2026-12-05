import { siteConfig } from "@/config/site";
import { PageHeading } from "@/components/page-heading";

export const metadata = { title: "Datenschutz", alternates: { canonical: `${siteConfig.url}/datenschutz` } };

export default function DatenschutzPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-14 sm:px-6 lg:px-8">
      <PageHeading eyebrow="Rechtliches" title="Datenschutz." />

      <div className="card space-y-5 p-6 text-muted">
        <p className="rounded-xl border border-dashed border-line p-4 text-sm">
          <strong className="text-ink">[NEEDS INPUT]</strong> – vollständige Datenschutzerklärung noch
          zu ergänzen. Keine Rechtsberatung; bitte vor Live-Gang prüfen lassen.
        </p>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-ink">Grundsatz dieser Seite</h2>
          <p className="text-sm">
            Diese Seite setzt aktuell <strong className="text-ink">keine eigenen Cookies/Tracker</strong>,
            hat <strong className="text-ink">kein Kontaktformular</strong> und speichert{" "}
            <strong className="text-ink">keine personenbezogenen Daten</strong>.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-ink">YouTube-Einbettung (Datenschutz-Hinweis)</h2>
          <p className="text-sm">
            Fertige Beats werden per <strong className="text-ink">YouTube</strong>-Embed gezeigt. Wir
            laden das YouTube-iframe <strong className="text-ink">erst nach deinem Klick</strong>
            („Abspielen“) und nutzen <strong className="text-ink">youtube-nocookie.com</strong>
            (Privacy-Enhanced-Mode). Die angezeigten Vorschaubilder sind{" "}
            <strong className="text-ink">selbst gehostet</strong> (kein Request an{" "}
            <code>i.ytimg.com</code> vor Klick). <strong className="text-ink">youtube-nocookie
            reduziert Cookies, ist aber keine Garantie für „keine Datenübermittlung“.</strong> Sobald
            du abspielst, können Daten (z. B. IP) an YouTube/Google übermittelt werden; eigene Cookies
            setzt unsere Seite dafür nicht. Rechtsgrundlage/Consent + AVV bitte mit rechtlicher
            Prüfung finalisieren.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-ink">Server-Logs / Hosting</h2>
          <p className="text-sm">
            Hosting auf <strong className="text-ink">Vercel</strong>; technisch notwendige Server-Logs
            können verarbeitet werden. [NEEDS INPUT: Verweis/AVV nach Live-Gang.]
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-ink">Work in Progress (/ids)</h2>
          <p className="text-sm">
            Öffentlich hörbar/teilbar, aber nicht indexiert. Zugriff über direkten Link. Schutz/Rechte
            an Audio-Dateien liegen bei skeepz.
          </p>
        </section>
      </div>
    </main>
  );
}
