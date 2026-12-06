"use client";

/** Lädt die Seite neu; für Fehlerzustände, in denen ein neuer Versuch hilft. */
export function ReloadButton({ children }: { children: React.ReactNode }) {
  return (
    <button type="button" className="btn btn-lime mt-5" onClick={() => window.location.reload()}>
      {children}
    </button>
  );
}
