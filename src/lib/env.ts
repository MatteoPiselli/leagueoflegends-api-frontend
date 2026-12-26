import "server-only";

const MIN_TOKEN_LENGTH = 32;
// Plain http would send the internal token in clear text: only allowed for a local backend.
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

export type ServerEnv = {
  /** Origin of the backend, e.g. `http://localhost:3000`. */
  backendOrigin: string;
  internalApiToken: string;
};

/**
 * Reads and checks the variables needed to call the backend. Called on each request rather
 * than at import time, so that `next build` does not need the secrets.
 */
export function getServerEnv(): ServerEnv {
  const { BACKEND_URL, INTERNAL_API_TOKEN } = process.env;

  if (!BACKEND_URL || !URL.canParse(BACKEND_URL)) {
    throw new Error("BACKEND_URL is missing or is not a URL");
  }
  const url = new URL(BACKEND_URL);
  const localHttp = url.protocol === "http:" && LOCAL_HOSTS.has(url.hostname);
  if (url.protocol !== "https:" && !localHttp) {
    throw new Error("BACKEND_URL must use https:// (http:// is accepted for localhost only)");
  }
  if (!INTERNAL_API_TOKEN || INTERNAL_API_TOKEN.length < MIN_TOKEN_LENGTH) {
    throw new Error(`INTERNAL_API_TOKEN is missing or shorter than ${MIN_TOKEN_LENGTH} characters`);
  }

  return { backendOrigin: url.origin, internalApiToken: INTERNAL_API_TOKEN };
}
