"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { WipPlayer } from "@/components/wip-player";
import { texte } from "@/content/texte";
import { STATUSES, isStatus, type WipStatus } from "@/lib/wip-format";
import type { WipTrack } from "@/lib/types";

/** Der Statusfilter steht in der Adresse: /stash?status=mix (wie der Filter der Beat-Liste). */
export function StashFilter({ tracks }: { tracks: WipTrack[] }) {
  return (
    // Ohne JavaScript und im vorgerenderten HTML: die ungefilterte Liste.
    <Suspense fallback={<WipPlayer tracks={tracks} />}>
      <FromUrl tracks={tracks} />
    </Suspense>
  );
}

function FromUrl({ tracks }: { tracks: WipTrack[] }) {
  const param = useSearchParams().get("status");
  const active: WipStatus | null = isStatus(param) ? param : null;
  // Nur Stati, die es gibt; mit nur einem gäbe es nichts zu filtern.
  const present = STATUSES.filter((s) => tracks.some((t) => t.status === s));
  const shown = active ? tracks.filter((t) => t.status === active) : tracks;

  function choose(next: WipStatus | null) {
    const url = new URL(window.location.href);
    if (next) url.searchParams.set("status", next);
    else url.searchParams.delete("status");
    window.history.replaceState(null, "", `${url.pathname}${url.search}`);
  }

  return (
    <>
      {present.length > 1 ? (
        <div role="group" aria-label={texte.stash.statusFilter} className="mb-6 flex flex-wrap gap-2">
          {[null, ...present].map((s) => (
            <button
              key={s ?? "alle"}
              type="button"
              aria-pressed={active === s}
              onClick={() => choose(s)}
              className="foot-toggle"
            >
              {s ? texte.stash.status[s] : texte.stash.statusAlle}
            </button>
          ))}
        </div>
      ) : null}
      {shown.length ? <WipPlayer tracks={shown} /> : <p className="player p-6 text-muted">{texte.stash.statusLeer}</p>}
    </>
  );
}
