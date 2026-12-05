# Work in Progress — WIP-Upload (implementiert, env-gated)

Stand: 2026-12-05

## Anforderung
- Unfertige Tracks, **nur Owner** kann hochladen, **nicht öffentlich listet**, **hart privat**, **direkter Share-Link**, **kein Geld**, **keine Datenbank**.

## Umgesetzt
- Route **`/ids`** (Work in Progress) + **`/ids/upload`** (Owner-UI) + **`/ids/wip/[slug]`** + Audio-Proxy **`/ids/wip/[slug]/audio`** + API **`POST /api/ids/upload`**.
- **`/api/ids/upload`:** Owner-only `Authorization: Bearer <IDS_UPLOAD_TOKEN>`; ohne Token **401/503**; kein öffentliches Upload. Multipart `file`; **Audio-Formate** mp3/wav/aif/aiff/flac/ogg/m4a; **max 50 MB**; sicherer **`Content-Type` aus `format`** (nicht `file.type`); `title`/`notes` gekürzt; `download`.
- **Speicher: private Vercel Blob** (`@vercel/blob`, `access:"private"`, `BLOB_READ_WRITE_TOKEN`, store `beatspage-wip`). **KEINE Datenbank.** Pfade `ids/wip/<slug>/{audio.*,meta.json}`. `slug` + `shareSecret` = `crypto.randomUUID`. 
- **`meta.json`** (keine DB): slug,title,format,mimeType(sicher),sizeBytes,uploadedAt,notes,download,audioPath,shareSecret. Laufzeit-validiert.
- **Hard-Private + Shareable:** `/ids/wip/<slug>?k=<shareSecret>`; ohne korrekten `k` **`notFound()`/404**; **per-Track-Key**; `noindex` + `robots` `/ids` + `X-Robots-Tag`; **nicht öffentlich verlinkt/gelistet**; hochgeladene WIPs nicht auf `/ids`. 
- **Audio-Proxy:** serverseitig aus privatem Blob; `Content-Type` sicher; **`X-Content-Type-Options: nosniff`**; **`Content-Disposition`** inline/attachment sicher; `Cache-Control private,no-store`; `noindex`; `k`-Check; keine öffentliche Storage-URL.
- **Share-Link** zurückgegeben; keine Token-/Storage-URLs. 
- **`IDS_UPLOAD_TOKEN`** (Owner-Upload) **gesetzt** (encrypted, nicht gedruckt); in Vercel Env abrufbar.

## Datenbank / Free
- **Keine DB nötig.** Privater Objekt-Speicher + JSON. 
- **Alles kostenlos möglich:** Vercel Hobby + **Vercel Blob Free-Tier** (Quota im Dashboard prüfen) ODER **Cloudflare R2** (10 GB kostenlos, $0 Egress, eigenes Token). Code nutzt nur `@vercel/blob`. Keine kostenpflichtige Dienstanbindung im Code. **Kein Geld verdienen.**

## Review / Ehrlichkeit
- **Code-Review-Gate** (`@code-review`/`@code-reviewer`) gelaufen. **Important gefunden + gefixt:** stored-XSS durch unvalidierten `Content-Type`/`mimeType` + fehlendes `nosniff`/`Content-Disposition` → sicherer `format`→MIME + `nosniff` + `Content-Disposition` + Laufzeit-Validierung `meta`.
- **`npm run lint` + `npm run build` grün; Production auf Vercel.** 
- **NICHT end-to-end getestet** (kein echter Upload in diesem Sandbox + kein Browser). Vor Nutzung verifizieren: Blob-Store + `BLOB_READ_WRITE_TOKEN` + `IDS_UPLOAD_TOKEN`, echte Audio hochladen, Link öffnen, `k` falsch→404, Download, noindex. 
- **Cache-Components:** kein `dynamic`/`revalidate`/`runtime`; dynamische WIP-Route + `<Suspense>` + `notFound`.
- **No DB**; SSRF/Storage-Traversal vermieden; `slug` server-`randomUUID`, `ext` sanitisiert; `title/notes` gekürzt; kein Secret-Leak; kein `any`.
