import Link from "next/link";
import { siteConfig } from "@/config/site";

async function currentYear(): Promise<number> {
  "use cache";
  return new Date().getFullYear();
}

export async function SiteFooter() {
  const year = await currentYear();

  return (
    <footer className="relative mt-10 overflow-hidden border-t border-line">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-40 h-72 bg-accent/10 blur-3xl" />

      <div className="relative mx-auto w-full max-w-6xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="meta">Beats · Work in Progress</p>
            <p className="chroma mt-2 font-display text-[clamp(3.2rem,13vw,9rem)] font-extrabold italic leading-[0.8] tracking-[-0.04em] text-accent">
              {siteConfig.name}
            </p>
          </div>
          <a
            href={siteConfig.youtubeChannelUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-ghost w-fit"
          >
            YouTube @Skeepz
            <span aria-hidden="true">↗</span>
          </a>
        </div>

        <div className="mt-10 grid gap-8 border-t border-line py-10 md:grid-cols-[1.6fr_1fr_1fr]">
          <div className="space-y-2">
            <p className="font-display text-lg font-bold">Beats, die drücken.</p>
            <p className="max-w-md text-sm text-muted">{siteConfig.description}</p>
          </div>

          <nav aria-label="Footer-Navigation" className="text-sm">
            <p className="meta mb-3">Navigation</p>
            <ul className="space-y-2">
              {siteConfig.nav.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="text-muted transition-colors hover:text-accent">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Rechtliches" className="text-sm">
            <p className="meta mb-3">Rechtliches</p>
            <ul className="space-y-2">
              <li><Link href="/impressum" className="text-muted transition-colors hover:text-accent">Impressum</Link></li>
              <li><Link href="/datenschutz" className="text-muted transition-colors hover:text-accent">Datenschutz</Link></li>
            </ul>
          </nav>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>
            © {year} {siteConfig.name}. Einige Beats können von Dritten sein; Rechte bleiben bei den
            jeweiligen Rechteinhabern. Finale Lizenzhinweise werden geklärt.
          </p>
          <p className="meta shrink-0">2026 · WIP</p>
        </div>
      </div>
    </footer>
  );
}
