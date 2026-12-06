import { beforeAll, describe, expect, it, vi } from "vitest";
import { playback } from "@/lib/playback";
import { radio, reshuffle, shuffle, type RadioItem } from "@/lib/radio";

const items: RadioItem[] = ["a", "b", "c", "d"].map((id) => ({ id, title: id.toUpperCase() }));

beforeAll(() => {
  vi.stubGlobal("window", { matchMedia: () => ({ matches: false }), localStorage: { getItem: () => null, setItem() {} } });
});

describe("shuffle", () => {
  it("liefert eine Permutation und ändert die Eingabe nicht", () => {
    const out = shuffle(items);
    expect(out.map((i) => i.id).sort()).toEqual(["a", "b", "c", "d"]);
    expect(items.map((i) => i.id)).toEqual(["a", "b", "c", "d"]);
  });
  it("reshuffle beginnt nicht mit dem zuletzt gespielten Beat", () => {
    for (let i = 0; i < 50; i++) expect(reshuffle(items, "a")[0].id).not.toBe("a");
    expect(reshuffle([items[0]], "a")).toHaveLength(1);
  });
});

describe("radio", () => {
  it("spielt jeden Beat einmal, mischt neu und geht bei Quellenwechsel aus", () => {
    radio.start(items);
    expect(radio.get().active).toBe(true);
    expect(playback.get()?.radio).toBe(true);
    const played = [radio.get().item!.id];
    for (let i = 0; i < 3; i++) {
      playback.ended(radio.get().item!.id); // Videoende gibt den nächsten
      played.push(radio.get().item!.id);
    }
    expect(new Set(played).size).toBe(4);
    const last = radio.get().item!.id;
    radio.next(); // Runde vorbei: neue Reihenfolge, nicht gleich der letzte
    expect(radio.get().item!.id).not.toBe(last);
    // Jemand startet ein Video von Hand: Radio endet, das Video läuft weiter.
    playback.start("zzz", "Z");
    expect(radio.get().active).toBe(false);
    expect(playback.get()?.id).toBe("zzz");
  });
  it("Stopp beendet auch das Video", () => {
    radio.start(items);
    radio.stop();
    expect(radio.get().active).toBe(false);
    expect(playback.get()).toBeNull();
  });
  it("leere Liste startet nichts", () => {
    radio.start([]);
    expect(radio.get().active).toBe(false);
  });
});
