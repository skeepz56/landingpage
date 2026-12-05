"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { siteConfig } from "@/config/site";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 border-b border-line/80 bg-bg/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="group flex items-center gap-2.5 rounded-full"
          onClick={() => setOpen(false)}
        >
          <span
            aria-hidden="true"
            className="grid size-9 place-items-center rounded-full text-black shadow-[0_0_34px_-8px_rgba(185,176,255,0.9)] transition-transform group-hover:rotate-6"
            style={{ background: "var(--iris)" }}
          >
            <span className="font-display text-lg font-extrabold italic">s</span>
          </span>
          <span className="font-display text-xl font-extrabold italic tracking-tight">
            {siteConfig.name}
          </span>
        </Link>

        <nav aria-label="Hauptnavigation" className="hidden md:block">
          <ul className="flex items-center gap-1 rounded-full border border-line bg-surface/60 p-1">
            {siteConfig.nav.map((item) => {
              const active = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
                      active
                        ? "bg-accent text-accent-ink"
                        : "text-muted hover:bg-white/5 hover:text-ink"
                    }`}
                  >
                    {item.label === "WIP" ? (
                      <span
                        aria-hidden="true"
                        className={`size-1.5 rounded-full ${active ? "bg-accent-ink" : "bg-accent-2"}`}
                      />
                    ) : null}
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <button
          type="button"
          className="inline-flex size-10 items-center justify-center rounded-full border border-line text-ink transition-colors hover:border-accent md:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Menü schließen" : "Menü öffnen"}
          onClick={() => setOpen((v) => !v)}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className="size-5">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>

      <div className="iris-line opacity-60" aria-hidden="true" />

      {open ? (
        <nav id="mobile-nav" aria-label="Mobilnavigation" className="border-t border-line bg-bg/95 backdrop-blur-xl md:hidden">
          <ul className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-3 sm:px-6">
            {siteConfig.nav.map((item) => {
              const active = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium ${
                      active ? "bg-accent text-accent-ink" : "text-muted hover:bg-surface hover:text-ink"
                    }`}
                    onClick={() => setOpen(false)}
                  >
                    {item.label === "WIP" ? (
                      <span aria-hidden="true" className={`size-1.5 rounded-full ${active ? "bg-accent-ink" : "bg-accent-2"}`} />
                    ) : null}
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
