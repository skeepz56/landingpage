import Link from "next/link";
import { connection } from "next/server";
import { ArrowIcon } from "@/components/icons";
import { texte } from "@/content/texte";
import { catalogStats, monthName, wrappedYears } from "@/lib/catalog-stats";
import type { Beat } from "@/lib/types";

const t = texte.stats;

const fmt = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 1 });

/** Zahlen im Wrapped-Stil. Nur echte Daten: was sich nicht belegen lässt (Stunden, Tempo), fehlt einfach. */
export async function StatsBand({ beats }: { beats: Beat[] }) {
  await connection(); // „dieses Jahr“ hängt vom Datum
  if (!beats.length) return null;
  const s = catalogStats(beats);
  const latest = wrappedYears(beats)[0];
  const cells: { label: string; value: string; note?: string; tone: string }[] = [
    { label: t.gesamt, value: fmt.format(s.total), tone: "text-accent-2" },
    { label: t.dieserJahr, value: fmt.format(s.thisYear), tone: "text-accent-4" },
  ];
  if (s.hours !== undefined) cells.push({ label: t.stunden, value: fmt.format(s.hours), tone: "text-accent-3" });
  if (s.topBpm) cells.push({ label: t.bpm, value: String(s.topBpm.bpm), note: `${s.topBpm.count} ${t.bpmAnzahl}`, tone: "text-accent" });
  if (s.busiestMonth) {
    cells.push({
      label: t.monat,
      value: `${monthName(s.busiestMonth.month)} ${s.busiestMonth.year}`,
      note: `${s.busiestMonth.count} ${t.bpmAnzahl}`,
      tone: "text-accent-3",
    });
  }
  return (
    <section aria-label={t.titel} className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <dl className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]">
        {cells.map((c) => (
          <div key={c.label} className="panel min-w-0 p-4">
            <dt className="text-xs text-muted">{c.label}</dt>
            <dd className={`mt-1 break-words font-display text-[clamp(1.5rem,5vw,2.4rem)] leading-tight ${c.tone}`}>{c.value}</dd>
            {c.note ? <dd className="font-mono text-xs text-muted">{c.note}</dd> : null}
          </div>
        ))}
      </dl>
      {latest ? (
        <p className="mt-4">
          <Link href={`/wrapped/${latest}`} className="inline-flex min-h-11 items-center gap-1 text-accent-3 underline">
            {t.rueckblick} {latest} <ArrowIcon />
          </Link>
        </p>
      ) : null}
    </section>
  );
}
