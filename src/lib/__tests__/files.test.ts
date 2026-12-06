import { describe, expect, it } from "vitest";
import { FILES_MAX, FILE_NAME_MAX, filePathFor, formatBytes, isFileName, parseFilePath, parseVersionPath, sanitizeFileName } from "@/lib/wip-format";
import { fileAccess, parseMeta, readFiles, withFile, withFileDownloadable, withoutFile } from "@/lib/wip-meta";

const SLUG = "123e4567-e89b-42d3-a456-426614174000";
const base = parseMeta(SLUG, { title: "T", uploadedAt: "2024-01-01T00:00:00Z", format: "wav" })!;

describe("Dateinamen", () => {
  it("akzeptiert nur strenge Namen", () => {
    for (const ok of ["master.wav", "Track_v2-final.mp3", "stems.zip", "a.flac", "x.aiff"]) expect(isFileName(ok)).toBe(true);
    for (const bad of ["", "../x.wav", "a/b.wav", "a\\b.wav", "a..b.wav", ".hidden.wav", "x.exe", "x.WAV", "x.wav ", "ä.wav", "x.wav.exe", "master", "a b.wav", "x".repeat(FILE_NAME_MAX) + ".wav"]) {
      expect(isFileName(bad)).toBe(false);
    }
  });

  it("sanitizeFileName macht Browser-Namen sicher", () => {
    expect(sanitizeFileName("Mein Track (Master) 24bit.WAV")).toBe("Mein_Track_Master_24bit.wav");
    expect(sanitizeFileName("Größe über Maß.mp3")).toBe("Groesse_ueber_Mass.mp3");
    expect(sanitizeFileName(["C:", "fakepath", "..", "stems.zip"].join(String.fromCharCode(92)))).toBe("stems.zip");
    expect(sanitizeFileName("x.aif")).toBe("x.aiff");
    expect(sanitizeFileName("../../etc/passwd")).toBeNull();
    expect(sanitizeFileName("virus.exe")).toBeNull();
    expect(sanitizeFileName("kein-ende")).toBeNull();
    expect(sanitizeFileName(".wav")).toBeNull();
    expect(sanitizeFileName("___.wav")).toBeNull();
    const long = sanitizeFileName(`${"a".repeat(300)}.zip`)!;
    expect(isFileName(long)).toBe(true);
  });

  it("Ergebnis von sanitizeFileName ist immer gültig", () => {
    for (const raw of ["a b c.wav", "..x..y...mp3", "ÄÖÜß.flac", "tab\tname.zip", "emoji😀.wav", "a--b__c.zip"]) {
      const s = sanitizeFileName(raw);
      if (s) expect(isFileName(s)).toBe(true);
    }
  });
});

describe("Upload-Pfad für Anhänge", () => {
  it("passt nur exakt zum Schema", () => {
    expect(parseFilePath(`ids/wip/${SLUG}/files/master.wav`)).toEqual({ slug: SLUG, name: "master.wav", ext: "wav" });
    expect(parseFilePath(filePathFor(SLUG, "stems.zip"))?.ext).toBe("zip");
    for (const bad of [
      `ids/wip/${SLUG}/files/../audio.wav`,
      `ids/wip/${SLUG}/files/a/b.wav`,
      `ids/wip/${SLUG}/files/x.exe`,
      `ids/wip/${SLUG}/files/`,
      `ids/wip/nicht-slug/files/a.wav`,
      `ids/other/${SLUG}/files/a.wav`,
      `ids/wip/${SLUG}/files/..wav`,
      `ids/wip/${SLUG}/file/a.wav`,
    ]) {
      expect(parseFilePath(bad)).toBeNull();
    }
  });

  it("Audio-Pfade und Anhang-Pfade überschneiden sich nicht", () => {
    expect(parseVersionPath(`ids/wip/${SLUG}/files/audio.wav`)).toBeNull();
    expect(parseFilePath(`ids/wip/${SLUG}/audio.wav`)).toBeNull();
  });
});

describe("Anhänge in meta.json", () => {
  it("alte meta.json hat keine Anhänge", () => {
    expect(base.files).toEqual([]);
  });

  it("liest nachsichtig und leitet Pfad und Typ selbst ab", () => {
    const files = readFiles(SLUG, [
      { name: "a.wav", path: "ids/wip/anderer/files/a.wav", sizeBytes: 5, contentType: "text/html", downloadable: true },
      { name: "a.wav", sizeBytes: 9 },
      { name: "../x.wav" },
      { name: "b.zip", sizeBytes: -1 },
      "müll",
    ]);
    expect(files).toEqual([
      { name: "a.wav", path: filePathFor(SLUG, "a.wav"), sizeBytes: 5, contentType: "audio/wav", downloadable: true },
      { name: "b.zip", path: filePathFor(SLUG, "b.zip"), sizeBytes: 0, contentType: "application/zip", downloadable: false },
    ]);
    expect(readFiles(SLUG, "x")).toEqual([]);
  });

  it("anfügen, ersetzen (Freigabe bleibt), freigeben, entfernen, Höchstzahl", () => {
    const entry = (name: string) => ({ name, path: filePathFor(SLUG, name), sizeBytes: 1, contentType: "audio/wav" });
    let meta = withFile(base, entry("a.wav"))!;
    expect(meta.files[0].downloadable).toBe(false);
    meta = withFileDownloadable(meta, "a.wav", true)!;
    meta = withFile(meta, { ...entry("a.wav"), sizeBytes: 7 })!;
    expect(meta.files).toHaveLength(1);
    expect(meta.files[0]).toMatchObject({ sizeBytes: 7, downloadable: true });
    expect(withFileDownloadable(meta, "fehlt.wav", true)).toBeNull();
    expect(withoutFile(meta, "fehlt.wav")).toBeNull();
    expect(withoutFile(meta, "a.wav")!.files).toEqual([]);
    for (let i = 0; i < FILES_MAX - 1; i++) meta = withFile(meta, entry(`f${i}.wav`))!;
    expect(meta.files).toHaveLength(FILES_MAX);
    expect(withFile(meta, entry("zuviel.wav"))).toBeNull();
  });
});

describe("Zugriff auf Anhänge", () => {
  const file = { downloadable: true };
  it("nicht freigegebene oder fehlende Dateien nie", () => {
    expect(fileAccess({ openLink: true }, { downloadable: false }, { shareDownload: true, tape: true })).toBe(false);
    expect(fileAccess({ openLink: true }, undefined, { shareDownload: null, tape: false })).toBe(false);
  });
  it("offener Link, Link mit Download oder Tape", () => {
    expect(fileAccess({ openLink: true }, file, { shareDownload: null, tape: false })).toBe(true);
    expect(fileAccess({ openLink: false }, file, { shareDownload: null, tape: false })).toBe(false);
    expect(fileAccess({ openLink: false }, file, { shareDownload: false, tape: false })).toBe(false);
    expect(fileAccess({ openLink: false }, file, { shareDownload: true, tape: false })).toBe(true);
    expect(fileAccess({ openLink: false }, file, { shareDownload: null, tape: true })).toBe(true);
  });
});

describe("formatBytes", () => {
  it("formatiert", () => {
    expect(formatBytes(500)).toBe("1 KB");
    expect(formatBytes(12.4 * 1024 * 1024)).toBe("12,4 MB");
    expect(formatBytes(2 * 1024 ** 3)).toBe("2,00 GB");
  });
});
