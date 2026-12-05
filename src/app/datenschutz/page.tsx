import { siteConfig } from "@/config/site";
import { PageHeading } from "@/components/page-heading";

export const metadata = { title: "Datenschutz", alternates: { canonical: `${siteConfig.url}/datenschutz` } };

const sections = [
  {
    title: "Grundsatz",
    text: "Diese Seite setzt keine Tracking-Cookies, nutzt keine Analyse-Werkzeuge und hat kein Kontaktformular.",
  },
  {
    title: "YouTube",
    text: "Das YouTube-Video wird erst geladen, wenn du auf Abspielen klickst (youtube-nocookie.com). Ab dann können Daten wie deine IP-Adresse an Google übertragen werden. Vorschaubilder liefert unser eigener Server aus.",
  },
  {
    title: "Player-Einstellung",
    text: "Der WIP-Player merkt sich die Lautstärke in deinem Browser (localStorage). Sie wird nicht an uns übertragen.",
  },
  {
    title: "Hosting",
    text: "Die Seite und die Audiodateien liegen bei Vercel. Dabei können technisch notwendige Server-Logs verarbeitet werden.",
  },
];

export default function DatenschutzPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
      <PageHeading title="Datenschutz" />
      <div className="space-y-8">
        {sections.map((s) => (
          <section key={s.title}>
            <h2 className="text-2xl italic">{s.title}</h2>
            <p className="mt-2 max-w-prose text-muted">{s.text}</p>
          </section>
        ))}
        <p className="border-t border-line pt-4 text-sm text-muted">
          Die vollständige Erklärung mit Angaben zum Verantwortlichen wird noch ergänzt.
        </p>
      </div>
    </main>
  );
}
