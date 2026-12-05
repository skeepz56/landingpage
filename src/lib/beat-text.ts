/** YouTube-Titel für die Anzeige zerlegen: Name in Anführungszeichen groß, Rest klein. */
export function splitTitle(title: string): { name: string; rest: string } {
  const quoted = title.match(/["“”]([^"“”]{2,40})["“”]/);
  if (!quoted) return { name: title, rest: "" };
  const rest = title
    .replace(quoted[0], " ")
    .replace(/[|[]\s*free\s*[|\]]/gi, " ")
    .replace(/\s*\|\s*/g, " · ")
    .replace(/\s+/g, " ")
    .replace(/^[\s·]+|[\s·]+$/g, "");
  return { name: quoted[1], rest };
}

export function formatBeatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleDateString("de-DE", { year: "numeric", month: "short", timeZone: "Europe/Berlin" });
}
