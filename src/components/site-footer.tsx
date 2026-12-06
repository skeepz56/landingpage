import Link from "next/link";
import { siteConfig } from "@/config/site";
import { texte } from "@/content/texte";
import { EffectsToggle } from "@/components/effects-toggle";
import { ShortcutsButton } from "@/components/shortcuts-dialog";
import { SoundToggle } from "@/components/sound-toggle";
import { ExternalIcon, RssIcon } from "@/components/icons";

async function currentYear(): Promise<number> {
  "use cache";
  return new Date().getFullYear();
}

const link = "inline-flex min-h-11 items-center gap-1 text-muted hover:text-ink hover:underline";

export async function SiteFooter() {
  const year = await currentYear();
  return (
    <footer className="mt-4 border-t border-line">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <p className="thermal font-display text-[clamp(1.75rem,6vw,2.75rem)] uppercase leading-none">
          {siteConfig.name}
        </p>
        <nav aria-label="Footer" className="mt-3 flex flex-wrap items-center gap-x-6 text-sm">
          <a href={siteConfig.youtubeChannelUrl} target="_blank" rel="noopener noreferrer" className={link}>
            YouTube <ExternalIcon />
          </a>
          <Link href="/datenschutz" className={link}>Datenschutz</Link>
          <a href="/feed.xml" title={texte.fusszeile.rssTitel} className={link}>
            {texte.fusszeile.rss} <RssIcon />
          </a>
          <EffectsToggle />
          <SoundToggle />
          <ShortcutsButton />
        </nav>
        <p className="mt-2 max-w-prose text-sm text-muted">
          © {year} {siteConfig.name}. {texte.fusszeile.hinweis}
        </p>
      </div>
    </footer>
  );
}
