// Pages a visitor can open without a session.
export const SIGN_IN_PATH = "/connexion";
export const ACCESS_PATH = "/acces";

/** Value of `?etat=` on the access page. */
export const ACCESS_STATES = ["sent", "full", "granted"] as const;
export type AccessState = (typeof ACCESS_STATES)[number];
const SLUGS: Record<AccessState, string> = { sent: "envoyee", full: "pleine", granted: "acceptee" };

export const accessPath = (state: AccessState) => `${ACCESS_PATH}?etat=${SLUGS[state]}`;

export function readAccessState(value: unknown): AccessState | null {
  return ACCESS_STATES.find((state) => SLUGS[state] === value) ?? null;
}

/** Value of `?error=` on the sign-in page when the backend cannot be reached. */
export const UNAVAILABLE_ERROR = "indisponible";
export const unavailablePath = `${SIGN_IN_PATH}?error=${UNAVAILABLE_ERROR}`;
