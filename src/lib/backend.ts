import "server-only";
import { getServerEnv } from "@/lib/env";
import { isRecord } from "@/lib/read";

// Enough for a read served from the backend's cache or a single Riot call. A full refresh
// chains several Riot calls and may need more: pass `timeoutMs`.
const DEFAULT_TIMEOUT_MS = 15_000;

declare const backendPathBrand: unique symbol;
/** A backend path whose dynamic parts have been encoded by `backendPath`. */
export type BackendPath = string & { readonly [backendPathBrand]: true };

/**
 * Builds a backend path and encodes every interpolated value, so that a player name such as
 * `a/b` or `..` can never point the request (and the internal token) at another route.
 *
 *     backendPath`/api/summoners/by-riot-id/${gameName}/${tagLine}`
 */
export function backendPath(strings: TemplateStringsArray, ...values: Array<string | number>): BackendPath {
  let path = strings[0] ?? "";
  values.forEach((value, index) => {
    const segment = String(value);
    if (segment === "" || segment === "." || segment === "..") {
      throw new BackendError(400, "INVALID_PATH", "Invalid path segment");
    }
    // encodeURIComponent throws on a lone surrogate.
    if (!segment.isWellFormed()) {
      throw new BackendError(400, "INVALID_PATH", "Invalid path segment");
    }
    path += encodeURIComponent(segment) + (strings[index + 1] ?? "");
  });
  if (!path.startsWith("/") || path.startsWith("//")) {
    throw new Error("A backend path starts with a single slash");
  }
  return path as BackendPath;
}

/** Error answered by the backend, or raised when it cannot be reached. */
export class BackendError extends Error {
  constructor(
    readonly status: number,
    /** Stable code from the backend, e.g. `SUMMONER_NOT_FOUND`. */
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "BackendError";
  }
}

export type BackendRequest = {
  method?: "GET" | "POST" | "DELETE";
  /** Sent as JSON. */
  body?: unknown;
  /** Signed-in user, e.g. `discord:123…`. The backend uses it for rate limits and owner checks. */
  userId?: string;
  timeoutMs?: number;
};

/**
 * Calls the backend from the Next server and returns the `data` of its answer.
 * Nothing is cached here: the backend owns the freshness of every resource. The timeout signal
 * also turns off Next's request deduplication, so wrap each read of a `queries.ts` in React's
 * `cache()` (primitive arguments) when several sections ask for the same resource.
 */
export async function backendFetch<T>(path: BackendPath, { method = "GET", body, userId, timeoutMs = DEFAULT_TIMEOUT_MS }: BackendRequest = {}): Promise<T> {
  const { backendOrigin, internalApiToken } = getServerEnv();

  const headers: Record<string, string> = { "X-Internal-Token": internalApiToken };
  if (userId) headers["X-User-Id"] = userId;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let response: Response;
  try {
    response = await fetch(backendOrigin + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      // A redirect would carry the internal token to another origin.
      redirect: "error",
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    // The cause is dropped on purpose: it can carry the request, headers included.
    if ((error as { name?: unknown } | null)?.name === "TimeoutError") {
      throw new BackendError(504, "BACKEND_TIMEOUT", "The backend took too long to answer");
    }
    throw new BackendError(503, "BACKEND_UNREACHABLE", "The backend did not answer");
  }

  if (response.status === 204) return undefined as T;

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const { code, message } = readError(payload);
    throw new BackendError(response.status, code, message);
  }
  if (!isRecord(payload) || !("data" in payload)) {
    throw new BackendError(502, "BACKEND_BAD_RESPONSE", "Unexpected answer from the backend");
  }
  return payload.data as T;
}

/** Why something asked of the backend cannot be shown. */
export type BackendProblem = "notFound" | "busy" | "unavailable";

/** Which message a backend error deserves. Its own words stay in the logs. */
export function problemOf(error: BackendError): BackendProblem {
  if (error.code === "SUMMONER_NOT_FOUND" || error.code === "MATCH_NOT_FOUND") return "notFound";
  // Riot's limit, or the backend's own limit per user.
  if (error.code === "RIOT_RATE_LIMITED" || error.status === 429) return "busy";
  return "unavailable";
}

/** Backend errors look like `{ error: { code, message } }`. */
function readError(payload: unknown): { code: string; message: string } {
  const error = isRecord(payload) ? payload.error : undefined;
  if (isRecord(error) && typeof error.code === "string" && typeof error.message === "string") {
    return { code: error.code, message: error.message };
  }
  return { code: "BACKEND_ERROR", message: "The backend answered with an error" };
}
