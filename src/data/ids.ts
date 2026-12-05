import type { UnfinishedTrack } from "@/lib/types";

/**
 * Work-in-Progress-Tracks für /ids.
 *
 * Phase 1: hier gepflegte Liste + Audio-URL aus Object Storage (R2/Blob).
 * Phase 2 (Owner-Upload, noch nicht aktiviert): siehe docs/IDS_UPLOAD.md.
 *
 * NICHTS erfinden – nur echte Dateien eintragen. Leere Liste => ehrlicher Empty-State.
 */
export const unfinishedTracks: UnfinishedTrack[] = [
  // Beispiel (nicht scharfgeschaltet):
  // {
  //   id: "example-001",
  //   slug: "example-wip-unerratbarer-slug",
  //   title: "Untitled Sketch 03",
  //   fileUrl: "https://<dein-bucket>.r2.dev/ids/example-001.mp3",
  //   format: "mp3",
  //   mimeType: "audio/mpeg",
  //   uploadedAt: "2026-12-05T00:00:00Z",
  //   visibility: "unlisted",
  //   download: false,
  //   notes: "WIP – unfertig, nicht für Weitergabe.",
  // },
];
