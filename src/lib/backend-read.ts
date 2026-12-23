import "server-only";
import { BackendError, backendFetch, problemOf, type BackendPath, type BackendProblem, type BackendRequest } from "@/lib/backend";

/**
 * A read for a section of a page: the answer once `read` recognises it, or why it cannot be
 * shown. It does not throw for an error of the backend, so a section that fails leaves the
 * others standing. `what` names the read in the logs.
 */
export async function readBackend<T>(what: string, path: BackendPath, read: (data: unknown) => T | null, request: BackendRequest = {}): Promise<T | BackendProblem> {
  try {
    const value = read(await backendFetch<unknown>(path, request));
    if (value !== null) return value;
    console.error(`${what} read failed: unexpected answer from the backend`);
    return "unavailable";
  } catch (error) {
    if (!(error instanceof BackendError)) throw error;
    const problem = problemOf(error);
    if (problem !== "notFound") console.error(`${what} read failed: ${error.status} ${error.code}`);
    return problem;
  }
}
