import { openWipAudio } from "@/lib/ids-storage";

function safeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 100) || "audio";
}

/** Serverseitiger Proxy aus privatem Blob; öffentlich hörbar + noindex; hartes Content-Handling. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const url = new URL(req.url);

  const audio = await openWipAudio(slug);
  if (!audio) return new Response("Not found", { status: 404 });

  const disposition = url.searchParams.get("download") === "1" ? "attachment" : "inline";

  return new Response(audio.stream, {
    headers: {
      "Content-Type": audio.contentType,               // sicherer Audio-/octet-stream-Typ
      "X-Content-Type-Options": "nosniff",             // kein Sniffing → kein HTML/XSS
      "Content-Disposition": `${disposition}; filename="${safeFilename(audio.filename)}"`,
      "Cache-Control": "public, max-age=3600",         // öffentlich hörbar; noindex separat
      "X-Robots-Tag": "noindex",
    },
  });
}
