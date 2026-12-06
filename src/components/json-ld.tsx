/** Strukturierte Daten als JSON-LD; "<" wird maskiert, damit nichts aus dem Script-Tag ausbrechen kann. */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
