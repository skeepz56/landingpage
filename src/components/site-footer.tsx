import Link from "next/link";
import { siteConfig } from "@/config/site";

const currentYear = new Date().getFullYear();

export function SiteFooter() {
  return (
    <footer className="border-t border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/40">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="space-y-2">
          <p className="text-sm font-semibold text-zinc-950 dark:text-white">
            {siteConfig.name}
          </p>
          <p className="max-w-md text-sm text-zinc-600 dark:text-zinc-400">
            {siteConfig.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {siteConfig.nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm text-zinc-600 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
            >
              {item.label}
            </Link>
          ))}
          <a
            href={`mailto:${siteConfig.email}`}
            className="text-sm text-zinc-600 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
          >
            E-Mail
          </a>
        </div>
      </div>

      <div className="border-t border-zinc-200 py-5 dark:border-zinc-800">
        <p className="mx-auto w-full max-w-6xl px-4 text-xs text-zinc-500 sm:px-6 lg:px-8">
          © {currentYear} {siteConfig.name}. Gebaut mit Next.js und
          gehostet auf Vercel.
        </p>
      </div>
    </footer>
  );
}
