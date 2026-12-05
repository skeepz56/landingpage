import Link from "next/link";
import { siteConfig } from "@/config/site";
import { ExternalIcon } from "@/components/icons";

async function currentYear(): Promise<number> {
  "use cache";
  return new Date().getFullYear();
}

const link = "inline-flex min-h-11 items-center gap-1 text-muted hover:text-ink hover:underline";

export async function SiteFooter() {
  const year = await currentYear();
  return (
    <footer className="border-t border-line">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <p className="font-display text-[clamp(4rem,18vw,6rem)] font-extrabold italic leading-[0.85] text-accent">
          {siteConfig.name}
        </p>
        <nav aria-label="Footer" className="mt-6 flex flex-wrap gap-x-6 text-sm">
          <a href={siteConfig.youtubeChannelUrl} target="_blank" rel="noopener noreferrer" className={link}>
            YouTube <ExternalIcon />
          </a>
          <Link href="/kontakt" className={link}>Kontakt</Link>
          <Link href="/impressum" className={link}>Impressum</Link>
          <Link href="/datenschutz" className={link}>Datenschutz</Link>
        </nav>
        <p className="mt-4 max-w-prose text-sm text-muted">
          © {year} {siteConfig.name}. Rechte bleiben bei den jeweiligen Rechteinhabern.
        </p>
      </div>
    </footer>
  );
}
