import { siteConfig } from "@/config/site";
import { texte } from "@/content/texte";
import { PageHeading } from "@/components/page-heading";

export const metadata = { title: "Datenschutz", alternates: { canonical: `${siteConfig.url}/datenschutz` } };

export default function DatenschutzPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
      <PageHeading title="Datenschutz" />
      <div className="space-y-8">
        {texte.datenschutz.map((s) => (
          <section key={s.titel}>
            <h2 className="text-xl">{s.titel}</h2>
            <p className="mt-2 max-w-prose text-muted">{s.text}</p>
          </section>
        ))}
      </div>
    </main>
  );
}
