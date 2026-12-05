import Link from "next/link";
import { siteConfig } from "@/config/site";

const features = [
  {
    title: "Schnell geladen",
    description:
      "Optimierte Assets, moderne Bildformate und ein schlankes Grundgerüst sorgen für kurze Ladezeiten.",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        aria-hidden="true"
        className="size-6"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M13 2 4.5 13.5H11l-1 8.5 8.5-11.5H12l1-8.5Z"
        />
      </svg>
    ),
  },
  {
    title: "Responsiv",
    description:
      "Vom Smartphone bis zum großen Monitor: Das Layout passt sich automatisch an jedes Gerät an.",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        aria-hidden="true"
        className="size-6"
      >
        <rect x="7" y="2" width="10" height="20" rx="2" />
        <path strokeLinecap="round" d="M11 18h2" />
      </svg>
    ),
  },
  {
    title: "Erweiterbar",
    description:
      "Heute eine Landingpage, später eine Web-App: Login, Datenbank und APIs sind ohne Stack-Wechsel möglich.",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        aria-hidden="true"
        className="size-6"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"
        />
      </svg>
    ),
  },
] as const;

const checklist = [
  "Klare Struktur und verständliche Inhalte",
  "Schnelle Ladezeiten und saubere Technik",
  "Automatisches Deployment über GitHub und Vercel",
  "Bereit für spätere Erweiterungen",
] as const;

const steps = [
  {
    title: "Kennenlernen",
    description: "Ziel, Zielgruppe und Inhalte werden in einem kurzen Gespräch geklärt.",
  },
  {
    title: "Umsetzen",
    description: "Design und Technik entstehen direkt im Projekt – mit laufenden Vorschauen.",
  },
  {
    title: "Veröffentlichen",
    description: "Ein Push zu GitHub, Vercel deployt automatisch, die Seite ist live.",
  },
] as const;

export default function Home() {
  return (
    <main className="flex-1">
      <section id="start" className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_50%_0%,rgba(99,102,241,0.16),transparent_70%)]"
        />
        <div className="mx-auto grid w-full max-w-6xl gap-14 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:items-center lg:px-8 lg:py-28">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300">
              <span className="size-1.5 rounded-full bg-indigo-500" aria-hidden="true" />
              Bereit für den Start
            </span>

            <h1 className="mt-6 max-w-xl text-4xl font-bold tracking-tight text-balance sm:text-5xl lg:text-6xl">
              Ideen, die{" "}
              <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent dark:from-indigo-400 dark:to-violet-400">
                sichtbar werden.
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-lg leading-8 text-zinc-600 dark:text-zinc-400">
              Eine moderne Landingpage, die Besucher überzeugt – schnell,
              responsiv und bereit für mehr. Von der ersten Idee bis zur
              Veröffentlichung.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="#kontakt"
                className="inline-flex h-12 items-center justify-center rounded-xl bg-zinc-950 px-6 text-sm font-semibold text-white shadow-lg shadow-zinc-950/10 transition-colors hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
              >
                Projekt starten
              </Link>
              <Link
                href="#leistungen"
                className="inline-flex h-12 items-center justify-center rounded-xl border border-zinc-300 bg-white px-6 text-sm font-semibold text-zinc-900 transition-colors hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:hover:bg-zinc-800"
              >
                Leistungen ansehen
              </Link>
            </div>

            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-zinc-200 pt-6 dark:border-zinc-800">
              <div>
                <dt className="text-xs text-zinc-500 dark:text-zinc-400">
                  Hosting
                </dt>
                <dd className="mt-1 text-sm font-semibold text-zinc-950 dark:text-white">
                  0 € Start
                </dd>
              </div>
              <div>
                <dt className="text-xs text-zinc-500 dark:text-zinc-400">
                  Geräte
                </dt>
                <dd className="mt-1 text-sm font-semibold text-zinc-950 dark:text-white">
                  100 % responsiv
                </dd>
              </div>
              <div>
                <dt className="text-xs text-zinc-500 dark:text-zinc-400">
                  Deployment
                </dt>
                <dd className="mt-1 text-sm font-semibold text-zinc-950 dark:text-white">
                  Automatisch
                </dd>
              </div>
            </dl>
          </div>

          <div className="relative">
            <div
              aria-hidden="true"
              className="absolute -inset-6 -z-10 rounded-[2rem] bg-gradient-to-br from-indigo-500/20 via-violet-500/10 to-transparent blur-2xl"
            />
            <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl shadow-zinc-950/10 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center gap-2 border-b border-zinc-200 bg-zinc-50 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-950/60">
                <span className="size-2.5 rounded-full bg-red-400" aria-hidden="true" />
                <span className="size-2.5 rounded-full bg-amber-400" aria-hidden="true" />
                <span className="size-2.5 rounded-full bg-emerald-400" aria-hidden="true" />
                <div className="ml-3 flex-1 rounded-md bg-white px-3 py-1 text-[11px] text-zinc-400 dark:bg-zinc-900 dark:text-zinc-500">
                  dein-projekt.vercel.app
                </div>
              </div>

              <div className="space-y-5 p-6 sm:p-8">
                <div className="h-28 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500" />
                <div className="space-y-2">
                  <div className="h-3 w-3/4 rounded-full bg-zinc-200 dark:bg-zinc-700" />
                  <div className="h-3 w-1/2 rounded-full bg-zinc-200 dark:bg-zinc-700" />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="h-16 rounded-lg border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950/60" />
                  <div className="h-16 rounded-lg border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950/60" />
                  <div className="h-16 rounded-lg border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950/60" />
                </div>
                <div className="h-10 w-36 rounded-lg bg-zinc-950 dark:bg-white" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        id="leistungen"
        aria-labelledby="leistungen-heading"
        className="border-t border-zinc-200 bg-zinc-50/70 py-20 dark:border-zinc-800 dark:bg-zinc-900/20"
      >
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
              Leistungen
            </p>
            <h2
              id="leistungen-heading"
              className="mt-2 text-3xl font-bold tracking-tight text-balance sm:text-4xl"
            >
              Alles, was eine moderne Seite braucht.
            </h2>
            <p className="mt-4 text-base leading-7 text-zinc-600 dark:text-zinc-400">
              Kein Baukasten-Limit, keine unnötige Komplexität. Ein sauberes
              Fundament, das mit deinen Anforderungen wachsen kann.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="group rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-lg dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="flex size-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition-colors group-hover:bg-indigo-100 dark:bg-indigo-500/10 dark:text-indigo-400 dark:group-hover:bg-indigo-500/20">
                  {feature.icon}
                </div>
                <h3 className="mt-5 text-base font-semibold text-zinc-950 dark:text-white">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="ueber-uns"
        aria-labelledby="ueber-uns-heading"
        className="py-20"
      >
        <div className="mx-auto grid w-full max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:items-center lg:px-8">
          <div>
            <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
              Über uns
            </p>
            <h2
              id="ueber-uns-heading"
              className="mt-2 text-3xl font-bold tracking-tight text-balance sm:text-4xl"
            >
              Von der Idee zur fertigen Seite.
            </h2>
            <p className="mt-4 text-base leading-7 text-zinc-600 dark:text-zinc-400">
              Gute Websites sind mehr als schöne Farben. Sie erzählen eine klare
              Geschichte, laden schnell und funktionieren auf jedem Gerät. Genau
              darauf kommt es an.
            </p>

            <ul className="mt-8 space-y-3">
              {checklist.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
                    <svg
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      aria-hidden="true"
                      className="size-3.5"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.704 5.296a1 1 0 0 1 0 1.415l-7.5 7.5a1 1 0 0 1-1.415 0l-3.5-3.5a1 1 0 1 1 1.415-1.415l2.793 2.793 6.793-6.793a1 1 0 0 1 1.414 0Z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </span>
                  <span className="text-sm leading-6 text-zinc-700 dark:text-zinc-300">
                    {item}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h3 className="text-lg font-semibold text-zinc-950 dark:text-white">
              So läuft es ab
            </h3>
            <ol className="mt-6 space-y-6">
              {steps.map((step, index) => (
                <li key={step.title} className="flex gap-4">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-zinc-950 text-xs font-bold text-white dark:bg-white dark:text-zinc-950">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-zinc-950 dark:text-white">
                      {step.title}
                    </p>
                    <p className="mt-1 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
                      {step.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section id="kontakt" aria-labelledby="kontakt-heading" className="pb-24">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-zinc-950 px-6 py-16 text-center shadow-2xl shadow-zinc-950/20 dark:bg-zinc-900 sm:px-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_60%_at_50%_0%,rgba(99,102,241,0.35),transparent_70%)]"
            />
            <div className="relative">
              <h2
                id="kontakt-heading"
                className="text-3xl font-bold tracking-tight text-balance text-white sm:text-4xl"
              >
                Bereit für deine Seite?
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-zinc-300">
                Schreib kurz, worum es gehen soll. Wir klären die Details und
                starten mit dem ersten Entwurf.
              </p>
              <a
                href={`mailto:${siteConfig.email}`}
                className="mt-8 inline-flex h-12 items-center justify-center rounded-xl bg-white px-6 text-sm font-semibold text-zinc-950 transition-colors hover:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                E-Mail schreiben
              </a>
              <p className="mt-4 text-sm text-zinc-400">{siteConfig.email}</p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
