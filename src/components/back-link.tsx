import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowIcon } from "@/components/icons";

/** Zurück-Link mit gespiegeltem Pfeil, der beim Darüberfahren ein Stück nach links rutscht. */
export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="back-link mb-6 inline-flex min-h-11 items-center gap-2 text-muted underline hover:text-ink">
      <ArrowIcon className="size-4 -scale-x-100" />
      {children}
    </Link>
  );
}
