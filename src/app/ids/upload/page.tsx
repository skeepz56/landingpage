import type { Metadata } from "next";
import { UploadForm } from "@/components/upload-form";
import { PageHeading } from "@/components/page-heading";

export const metadata: Metadata = {
  title: "WIP hochladen",
  robots: { index: false, follow: false },
};

export default function IdsUploadPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-14 sm:px-6 lg:px-8">
      <PageHeading eyebrow="Owner only · nicht indexiert" title="WIP hochladen.">
        <p>
          Nur für dich. Erfordert <code className="text-ink">Verfizierung</code>. Erzeugt einen
          <strong className="text-ink"> teilbaren Link</strong>. Keine Datenbank, kein öffentliches
          Listing. Die Datei liegt im privaten Vercel-Blob-Store; Wiedergabe/Download über
          serverseitigen Proxy.
        </p>
      </PageHeading>

      <div className="card p-6">
        <UploadForm />
      </div>
    </main>
  );
}
