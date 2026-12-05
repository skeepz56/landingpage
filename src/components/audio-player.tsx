import type { UnfinishedTrack } from "@/lib/types";

const MIME_BY_FORMAT: Record<UnfinishedTrack["format"], string | undefined> = {
  mp3: "audio/mpeg",
  wav: "audio/wav",
  aiff: "audio/aiff",
  flac: "audio/flac",
  ogg: "audio/ogg",
  m4a: "audio/mp4",
  other: undefined,
};

export function AudioPlayer({ track }: { track: UnfinishedTrack }) {
  const mimeType = track.mimeType ?? MIME_BY_FORMAT[track.format];
  const downloadName = `${track.slug}.${track.format === "other" ? "audio" : track.format}`;

  return (
    <div className="space-y-3">
      <audio
        controls
        preload="metadata"
        aria-label={`${track.title} abspielen`}
        className="w-full"
      >
        <source src={track.fileUrl} type={mimeType} />
        Dein Browser kann dieses Audio nicht abspielen.{" "}
        <a href={track.fileUrl}>Audio herunterladen</a>.
      </audio>
      {track.download ? (
        <a
          href={track.fileUrl}
          download={downloadName}
          className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-medium text-ink transition-colors hover:border-accent hover:text-accent"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className="size-4">
            <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 21h16" />
          </svg>
          Herunterladen ({track.format.toUpperCase()})
        </a>
      ) : null}
    </div>
  );
}
