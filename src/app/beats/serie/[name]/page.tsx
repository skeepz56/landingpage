import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GroupPage } from "@/components/group-page";
import { siteConfig } from "@/config/site";
import { texte } from "@/content/texte";
import { findSeries, seriesGroups } from "@/lib/groups";
import { getBeats } from "@/lib/youtube";

type Props = { params: Promise<{ name: string }> };

/** Mit Cache Components braucht die Route mindestens einen Parameter; ohne gepflegte Serien steht ein Platzhalter da, der 404 liefert. */
export async function generateStaticParams() {
  const groups = seriesGroups(await getBeats());
  return groups.length ? groups.map((g) => ({ name: g.slug })) : [{ name: "__leer__" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const group = findSeries(await getBeats(), (await params).name);
  if (!group) notFound();
  const description = `${group.beats.length} ${texte.gruppen.beats} ${texte.gruppen.inSerie}: ${group.name}.`;
  const url = `${siteConfig.url}/beats/serie/${group.slug}`;
  return { title: group.name, description, alternates: { canonical: url }, openGraph: { title: `${group.name} · skeepz`, description, url } };
}

async function Detail({ params }: Props) {
  const group = findSeries(await getBeats(), (await params).name);
  if (!group) notFound();
  return <GroupPage group={group} kind="serie" />;
}

export default function SeriePage({ params }: Props) {
  return (
    <Suspense fallback={<main className="mx-auto w-full max-w-6xl px-4 py-12"><div className="skeleton h-96" /></main>}>
      <Detail params={params} />
    </Suspense>
  );
}
