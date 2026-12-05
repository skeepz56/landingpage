export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="panel p-8">
      <h2 className="text-xl">{title}</h2>
      <p className="mt-2 max-w-prose text-muted">{description}</p>
    </div>
  );
}
