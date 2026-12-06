import { LYRICS_MAX, NOTES_MAX, TITLE_MAX, isStatus, isVideoId, parseCredits, parseMarkers } from "@/lib/wip-format";
import type { WipChanges } from "@/lib/ids-storage";

/**
 * Prüft die vom Browser gesendeten Felder. null bei unbekanntem Feld, falschem Typ,
 * leerem Titel oder zu langem Wert, damit nichts stillschweigend gekürzt wird.
 */
export function parseFields(value: unknown): WipChanges | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const out: WipChanges = {};
  for (const [key, field] of Object.entries(value)) {
    if (key === "title" && typeof field === "string") {
      const title = field.trim();
      if (!title || title.length > TITLE_MAX) return null;
      out.title = title;
    } else if (key === "notes" && typeof field === "string") {
      const notes = field.trim();
      if (notes.length > NOTES_MAX) return null;
      out.notes = notes;
    } else if (key === "status" && isStatus(field)) {
      out.status = field;
    } else if (key === "releasedVideoId" && typeof field === "string") {
      // Leer = Verknüpfung entfernen.
      const id = field.trim();
      if (id && !isVideoId(id)) return null;
      out.releasedVideoId = id;
    } else if (key === "lyrics" && typeof field === "string") {
      const lyrics = field.trim();
      if (lyrics.length > LYRICS_MAX) return null;
      out.lyrics = lyrics;
    } else if (key === "credits") {
      const credits = parseCredits(field);
      if (!credits) return null;
      out.credits = credits;
    } else if (key === "markers") {
      const markers = parseMarkers(field);
      if (!markers) return null;
      out.markers = markers;
    } else if ((key === "download" || key === "listed" || key === "openLink") && typeof field === "boolean") {
      out[key] = field;
    } else {
      return null;
    }
  }
  return out;
}
