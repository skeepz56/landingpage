import { BackLink } from "@/components/back-link";
import { BeatCard } from "@/components/beat-card";
import { ExternalIcon } from "@/components/icons";
import { PageHeading } from "@/components/page-heading";
import { texte } from "@/content/texte";
import { spanText, type Group } from "@/lib/groups";

/** Gemeinsame Ansicht für /beats/serie/<name> und /collabs/<name>. */
export function GroupPage({ group, kind }: { group: Group; kind: "serie" | "collab" }) {
  const t = texte.gruppen;
  const n = group.beats.length;
  const count = `${n} ${n === 1 ? t.beat : t.beats}`;
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <BackLink href="/beats">{texte.beats.zurueckListe}</BackLink>
      <PageHeading title={group.name}>
        <p>{kind === "serie" ? `${count} ${t.inSerie}. ${spanText(group.beats)}.` : `${count} ${t.mitCollab} ${group.name}. ${spanText(group.beats)}.`}</p>
        {group.url ? (
          <p>
            <a href={group.url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
              {t.zumArtist} <ExternalIcon />
            </a>
          </p>
        ) : null}
      </PageHeading>
      <h2 className="sr-only">{texte.beats.titel}</h2>
      <ul className="grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {group.beats.map((beat) => (
          <li key={beat.id} className="min-w-0">
            <BeatCard beat={beat} />
          </li>
        ))}
      </ul>
    </main>
  );
}
