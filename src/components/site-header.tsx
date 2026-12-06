"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { siteConfig } from "@/config/site";
import { ReactiveToggle } from "@/components/reactive-toggle";
import { EffectsToggle } from "@/components/effects-toggle";

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="site-header sticky top-0 z-50 border-b border-line bg-bg/80 backdrop-blur-md">
      <div className="mx-auto flex min-h-16 w-full max-w-6xl flex-wrap items-center justify-between gap-x-2 px-3 sm:gap-x-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex min-h-11 items-center">
          <span className="brand">{siteConfig.name}</span>
        </Link>
        <nav aria-label="Hauptnavigation">
          <ul className="flex items-center gap-0.5 sm:gap-1">
            {siteConfig.nav.map((item) => {
              const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <li key={item.href} className={item.href === "/" ? "hidden sm:block" : undefined}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className="nav-link"
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
            <li>
              <ReactiveToggle />
            </li>
            <li>
              <EffectsToggle />
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
