import type { Metadata } from "next";
import { Suspense } from "react";
import { BeatMetaEditor } from "@/components/beat-meta-editor";
import { PageHeading } from "@/components/page-heading";
import { texte } from "@/content/texte";
import { beatName, formatBeatDate } from "@/lib/beat-text";
import { getBeats } from "@/lib/youtube";

export const metadata: Metadata = { title: "Beat-Angaben pflegen", robots: { index: false, follow: false } };

async function Editor() {
  const beats = (await getBeats()).map((b) => ({ id: b.id, name: beatName(b).name, title: b.title, date: formatBeatDate(b.publishedAt) }));
  return <BeatMetaEditor beats={beats} />;
}

export default function BeatMetaPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
      <PageHeading title={texte.beatMeta.seitenTitel}>
        <p>{texte.beatMeta.intro}</p>
      </PageHeading>
      <Suspense fallback={<div className="skeleton h-40" />}>
        <Editor />
      </Suspense>
    </main>
  );
}
