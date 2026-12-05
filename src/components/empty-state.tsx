export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="card border-dashed px-6 py-14 text-center">
      <p className="num text-2xl text-ink">{title}</p>
      {description ? <p className="mx-auto mt-2 max-w-md text-sm text-muted">{description}</p> : null}
    </div>
  );
}
