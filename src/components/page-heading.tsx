import type { ReactNode } from "react";

export function PageHeading({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-10">
      <h1 className="text-[clamp(3rem,10vw,6rem)] leading-[0.85]">{title}</h1>
      {children ? <div className="mt-5 max-w-prose space-y-3 text-lg text-muted">{children}</div> : null}
    </header>
  );
}
