import Link from "next/link";
import { connection } from "next/server";
import type { CSSProperties } from "react";
import { ArrowIcon } from "@/components/icons";
import { Countdown } from "@/components/countdown";
import { texte } from "@/content/texte";
import { beatName } from "@/lib/beat-text";
import { listPublicWip } from "@/lib/ids-storage";
import { classifyUpcoming, formatCountdown } from "@/lib/upcoming";
import { readUpcoming } from "@/lib/upcoming-storage";
import type { Beat } from "@/lib/types";

const t = texte.demnaechst;
const date = (iso: string) => new Date(iso).toLocaleString("de-DE", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" });

/** Karte „Demnächst“ im Hero-Bereich: Countdown zum nächsten Release; abgelaufene Einträge werden zum Link oder verschwinden. */
export async function UpcomingCard({ beats, step }: { beats: Beat[]; step: number }) {
  await connection(); // Countdown und Ablauf hängen von der Uhrzeit
  const stored = await readUpcoming().catch((error) => {
    console.error("Demnächst nicht ladbar", error instanceof Error ? error.message : "");
    return null;
  });
  if (!stored) return null;
  const { now, upcoming, released } = classifyUpcoming(stored.items, beats);
  if (!upcoming.length && !released.length) return null;

  const [next, ...later] = upcoming;
  let snippet: { slug: string; title: string } | null = null;
  if (next?.slug) {
    const found = (await listPublicWip().catch(() => [])).find((m) => m.slug === next.slug);
    if (found) snippet = { slug: found.slug, title: found.title };
  }

  return (
    <aside aria-label={t.titel} className="intro panel mt-6 max-w-md p-4" style={{ "--i": step } as CSSProperties}>
      <p className="font-display text-sm text-accent-4">{t.titel}</p>
      {next ? (
        <div className="mt-2">
          <p className="break-words font-display text-2xl">{next.name}</p>
          <p className="font-mono text-xs text-muted">{date(next.date)}</p>
          <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
            <span className="text-sm text-muted">{t.countdown}</span>
            <Countdown target={next.date} initial={formatCountdown(Date.parse(next.date) - now)} className="font-mono text-xl tabular-nums text-accent-2" />
          </p>
          {snippet ? (
            <Link href={`/stash/wip/${snippet.slug}`} className="inline-flex min-h-11 items-center gap-1 text-sm text-accent-3 underline">
              {t.snippet}: {snippet.title} <ArrowIcon />
            </Link>
          ) : null}
        </div>
      ) : null}
      {later.length ? (
        <div className="mt-3 border-t border-line pt-2">
          <p className="text-xs text-muted">{t.weitere}</p>
          <ul className="mt-1 space-y-0.5 text-sm">
            {later.map((entry) => (
              <li key={entry.id} className="break-words">
                {entry.name} <span className="font-mono text-xs text-muted">{date(entry.date)}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {released.map(({ entry, beat }) => (
        <p key={entry.id} className="mt-3 border-t border-line pt-1">
          <Link href={`/beats/${beat.slug}`} prefetch className="inline-flex min-h-11 flex-wrap items-center gap-x-2 text-accent-2 hover:underline">
            <span className="text-sm text-muted">{t.jetztDraussen}:</span> {beatName(beat).name} <ArrowIcon />
          </Link>
        </p>
      ))}
    </aside>
  );
}
