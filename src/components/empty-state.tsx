export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-3xl border border-dashed border-line-strong p-8">
      <h2 className="text-2xl italic">{title}</h2>
      <p className="mt-2 max-w-prose text-muted">{description}</p>
    </div>
  );
}
