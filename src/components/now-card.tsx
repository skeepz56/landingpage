import Link from "next/link";
import { connection } from "next/server";
import type { CSSProperties } from "react";
import { texte } from "@/content/texte";
import { ArrowIcon } from "@/components/icons";
import { listPublicWip } from "@/lib/ids-storage";
import { vorZeit } from "@/lib/now-input";
import { readNow } from "@/lib/now-storage";

/** Kleine Karte „Gerade dran“ im Hero-Bereich; nur wenn der Besitzer etwas gesetzt und nicht ausgeblendet hat. */
export async function NowCard({ step }: { step: number }) {
  await connection(); // „vor 2 Tagen“ hängt von der Uhrzeit
  const now = await readNow().catch((error) => {
    console.error("Status nicht ladbar", error instanceof Error ? error.message : "");
    return null;
  });
  if (!now || now.hidden) return null;

  // Snippet-Link nur, wenn der Track öffentlich ist (sonst führte er ins Leere).
  let snippet: { slug: string; title: string } | null = null;
  if (now.slug) {
    const found = (await listPublicWip().catch(() => [])).find((m) => m.slug === now.slug);
    if (found) snippet = { slug: found.slug, title: found.title };
  }

  return (
    <aside aria-label={texte.jetzt.titel} className="intro panel mt-6 max-w-md p-4" style={{ "--i": step } as CSSProperties}>
      <p className="flex items-baseline justify-between gap-3 text-xs">
        <span className="font-display text-sm text-accent-2">{texte.jetzt.titel}</span>
        <time dateTime={now.updatedAt} className="font-mono text-muted">
          {vorZeit(now.updatedAt)}
        </time>
      </p>
      <p className="mt-2 break-words">{now.text}</p>
      {now.bpm || snippet ? (
        <p className="flex flex-wrap items-center gap-x-4 text-sm">
          {now.bpm ? (
            <span className="font-mono text-muted">
              {now.bpm} {texte.jetzt.bpm}
            </span>
          ) : null}
          {snippet ? (
            <Link href={`/stash/wip/${snippet.slug}`} className="inline-flex min-h-11 items-center gap-1 text-accent-3 underline">
              {texte.jetzt.snippet}: {snippet.title} <ArrowIcon />
            </Link>
          ) : null}
        </p>
      ) : null}
    </aside>
  );
}
