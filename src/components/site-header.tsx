"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { siteConfig } from "@/config/site";
import { ReactiveToggle } from "@/components/reactive-toggle";

/** Schwebende Milchglas-Leiste: Wortmarke, drei Hauptpunkte, kleiner React-Schalter. */
export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="site-header">
      <div className="site-bar">
        <Link href="/" className="flex min-h-11 items-center">
          <span className="brand">{siteConfig.name}</span>
        </Link>
        <nav aria-label="Hauptnavigation">
          <ul className="flex items-center">
            {siteConfig.nav.map((item) => {
              const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <li key={item.href}>
                  <Link href={item.href} aria-current={active ? "page" : undefined} className="nav-link">
                    {item.label}
                  </Link>
                </li>
              );
            })}
            <li className="ml-1.5 pl-2 sm:ml-2.5 sm:pl-3.5 border-l border-white/10">
              <ReactiveToggle />
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
