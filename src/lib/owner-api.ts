/** Client: Aufrufe der Besitzer-Endpunkte. Das Passwort bleibt nur im Arbeitsspeicher der Seite. */

export type ApiErrorKind = "passwort" | "netz" | "speicher" | "fehlt" | "angaben" | "konflikt";

export class ApiError extends Error {
  constructor(readonly kind: ApiErrorKind) {
    super(kind);
  }
}

const KINDS: Record<number, ApiErrorKind> = { 400: "angaben", 401: "passwort", 404: "fehlt", 409: "konflikt" };

export function authHeaders(password: string): Record<string, string> {
  // HTTP-Header können nur Latin-1; andere Eingaben würden wie ein Netzfehler aussehen.
  if (/[^\x20-\xff]/.test(password)) throw new ApiError("passwort");
  return { authorization: `Bearer ${password}` };
}

export async function ownerFetch(path: string, password: string, method = "GET", body?: unknown): Promise<Response> {
  const headers = authHeaders(password);
  if (body !== undefined) headers["content-type"] = "application/json";
  let res: Response;
  try {
    res = await fetch(path, { method, headers, cache: "no-store", body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError("netz");
  }
  if (!res.ok) throw new ApiError(KINDS[res.status] ?? "speicher");
  return res;
}

export const errorKind = (error: unknown): ApiErrorKind => (error instanceof ApiError ? error.kind : "speicher");
