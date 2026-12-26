import "server-only";
import { cookies } from "next/headers";
import { formatRiotId, isRiotId, parseRiotId, sameRiotId, type RiotId } from "@/lib/riot-id";

const COOKIE = "recent-searches";
export const MAX_RECENT = 5;
const SIX_MONTHS_S = 180 * 24 * 60 * 60;

/** Puts a search first, without a second copy of the same player, and keeps the last five. */
export function addRecent(recent: RiotId[], riotId: RiotId): RiotId[] {
  return [riotId, ...recent.filter((other) => !sameRiotId(other, riotId))].slice(0, MAX_RECENT);
}

/** The cookie comes from the browser: anything that is not a list of Riot IDs is dropped. */
export function readRecent(value: string | undefined): RiotId[] {
  if (!value) return [];
  let list: unknown;
  try {
    list = JSON.parse(value);
  } catch {
    return [];
  }
  if (!Array.isArray(list)) return [];
  return list
    .slice(0, MAX_RECENT)
    .map((entry) => (typeof entry === "string" ? parseRiotId(entry) : "empty"))
    .filter(isRiotId);
}

/** Last searches of this browser, the most recent first. */
export async function getRecentSearches(): Promise<RiotId[]> {
  return readRecent((await cookies()).get(COOKIE)?.value);
}

/** Only from a Server Action: a page cannot write a cookie. */
export async function rememberSearch(riotId: RiotId): Promise<void> {
  const store = await cookies();
  const recent = addRecent(readRecent(store.get(COOKIE)?.value), riotId);
  store.set(COOKIE, JSON.stringify(recent.map(formatRiotId)), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: SIX_MONTHS_S,
    path: "/",
  });
}
