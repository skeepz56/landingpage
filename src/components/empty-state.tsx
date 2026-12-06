import type { ReactNode } from "react";

export function EmptyState({ title, description, children }: { title: string; description: string; children?: ReactNode }) {
  return (
    <div className="panel p-8">
      <h2 className="text-xl">{title}</h2>
      <p className="mt-2 max-w-prose text-muted">{description}</p>
      {children}
    </div>
  );
}
