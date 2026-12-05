import type { Metadata } from "next";
import { UploadForm } from "@/components/upload-form";
import { PageHeading } from "@/components/page-heading";

export const metadata: Metadata = { title: "Track hochladen", robots: { index: false, follow: false } };

export default function IdsUploadPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
      <PageHeading title="Hochladen">
        <p>Nur für skeepz. Nach dem Upload bekommst du einen Link zum Verschicken.</p>
      </PageHeading>
      <div className="player rounded-3xl p-5 sm:p-7">
        <UploadForm />
      </div>
    </main>
  );
}
