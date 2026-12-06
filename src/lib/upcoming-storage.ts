import { cacheLife, cacheTag } from "next/cache";
import { get, put } from "@vercel/blob";
import { parseUpcoming, type Upcoming, type UpcomingEntry } from "@/lib/upcoming";

/** Server-only. „Demnächst“ als privater Blob `site/upcoming.json`; selten geschrieben, gelesen mit Cache + Tag "upcoming". */
const PATH = "site/upcoming.json";
const token = () => process.env.BLOB_READ_WRITE_TOKEN;

/** Direkt aus dem Speicher (Besitzer-API). null, wenn nichts gesetzt ist; wirft bei Speicherfehlern. */
export async function readUpcomingRaw(): Promise<Upcoming | null> {
  if (!token()) return null;
  const res = await get(PATH, { access: "private", token: token(), useCache: false });
  if (!res || res.statusCode !== 200) return null;
  try {
    return parseUpcoming(JSON.parse(await new Response(res.stream).text()));
  } catch {
    return null;
  }
}

/** Für die Startseite: zwischengespeichert, die Besitzer-API löscht den Tag "upcoming" beim Speichern. */
export async function readUpcoming(): Promise<Upcoming | null> {
  "use cache";
  cacheTag("upcoming");
  cacheLife("hours");
  return readUpcomingRaw();
}

export async function writeUpcoming(items: UpcomingEntry[]): Promise<Upcoming> {
  const value: Upcoming = { items, updatedAt: new Date().toISOString() };
  await put(PATH, JSON.stringify(value), {
    access: "private",
    contentType: "application/json",
    token: token(),
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 60,
  });
  return value;
}
