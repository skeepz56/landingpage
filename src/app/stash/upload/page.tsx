import { texte } from "@/content/texte";
import type { Metadata } from "next";
import { OwnerArea } from "@/components/owner-area";
import { PageHeading } from "@/components/page-heading";

export const metadata: Metadata = { title: "Stash hochladen und verwalten", robots: { index: false, follow: false } };

export default function StashUploadPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
      <PageHeading title={texte.upload.seitenTitel}>
        <p>{texte.upload.intro}</p>
      </PageHeading>
      <OwnerArea />
    </main>
  );
}
