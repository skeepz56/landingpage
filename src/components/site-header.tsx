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
        <Link href="/" className="brand-link flex min-h-11 items-center">
          <span className="brand">{siteConfig.name}</span>
        </Link>
        <nav aria-label="Hauptnavigation">
          <ul className="flex items-center">
            {siteConfig.nav.map((item) => {
              const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <li key={item.href} className={item.href === "/" ? "nav-start" : undefined}>
                  <Link href={item.href} aria-current={active ? "page" : undefined} className="nav-link">
                    {item.label}
                  </Link>
                </li>
              );
            })}
            <li className="nav-divider">
              <ReactiveToggle />
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
