import { siteConfig } from "@/config/site";
import { PageHeading } from "@/components/page-heading";

export const metadata = { title: "Impressum", alternates: { canonical: `${siteConfig.url}/impressum` } };

export default function ImpressumPage() {
  const { name, address, email } = siteConfig.legal;
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
      <PageHeading title="Impressum" />
      {name && address && email ? (
        <address className="space-y-1 not-italic">
          <p>{name}</p>
          <p className="whitespace-pre-line">{address}</p>
          <p>
            <a href={`mailto:${email}`} className="underline">{email}</a>
          </p>
        </address>
      ) : (
        <p className="text-muted">Die Anbieterangaben werden derzeit ergänzt.</p>
      )}
    </main>
  );
}
