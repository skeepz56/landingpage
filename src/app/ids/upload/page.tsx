import { texte } from "@/content/texte";
import type { Metadata } from "next";
import { UploadForm } from "@/components/upload-form";
import { PageHeading } from "@/components/page-heading";

export const metadata: Metadata = { title: "Track hochladen", robots: { index: false, follow: false } };

export default function IdsUploadPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
      <PageHeading title={texte.upload.titel}>
        <p>{texte.upload.intro}</p>
      </PageHeading>
      <div className="player p-5 sm:p-7">
        <UploadForm />
      </div>
    </main>
  );
}
