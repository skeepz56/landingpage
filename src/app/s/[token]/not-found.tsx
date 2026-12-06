import type { Metadata } from "next";
import Link from "next/link";
import { texte } from "@/content/texte";
import { PageHeading } from "@/components/page-heading";

const t = texte.link;

export const metadata: Metadata = { title: t.abgelaufenTitel, robots: { index: false, follow: false } };

export default function LinkAbgelaufen() {
  return (
    <main data-zone="stash" className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <PageHeading title={t.abgelaufenTitel}>
        <p>{t.abgelaufenText}</p>
      </PageHeading>
      <Link href="/" className="btn btn-ghost">
        {t.start}
      </Link>
    </main>
  );
}
