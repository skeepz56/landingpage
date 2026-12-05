import type { ReactNode } from "react";

export function PageHeading({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="relative isolate mb-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-10 -top-24 -z-10 size-72 rounded-full bg-accent/20 blur-3xl"
      />
      <span className="pill">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-accent-2 pulse-dot" />
        {eyebrow}
      </span>
      <h1 className="chroma mt-4 font-display text-[clamp(2.8rem,8vw,6rem)] font-extrabold italic leading-[0.82] tracking-[-0.035em]">
        {title}
      </h1>
      {children ? <div className="mt-5 max-w-2xl space-y-3 text-muted">{children}</div> : null}
    </header>
  );
}
