// A Riot ID is written `Name#TAG`. Pure helpers: safe to import from client components.

export type RiotId = { gameName: string; tagLine: string };

/** Most characters the search field takes: longer than any Riot ID. */
export const MAX_TYPED = 40;

/** Why a typed Riot ID cannot be searched. */
export type RiotIdProblem = "empty" | "noTag" | "name" | "tag";

// Same rules as the backend (`summoner.schema.ts`), a little wider than Riot's for old accounts.
const GAME_NAME = /^[\p{L}\p{N} _.]{1,16}$/u;
const TAG_LINE = /^[\p{L}\p{N}]{2,5}$/u;

function check(gameName: string, tagLine: string): RiotId | RiotIdProblem {
  // A name made of dots alone would read as a folder in the address of a backend route.
  if (!GAME_NAME.test(gameName) || /^\.+$/.test(gameName)) return "name";
  if (!TAG_LINE.test(tagLine)) return "tag";
  return { gameName, tagLine };
}

/** Reads what was typed in the search field. */
export function parseRiotId(input: string): RiotId | RiotIdProblem {
  const typed = input.trim();
  if (!typed) return "empty";
  const hash = typed.lastIndexOf("#");
  if (hash < 0) return "noTag";
  return check(typed.slice(0, hash).trim(), typed.slice(hash + 1).trim());
}

export const isRiotId = (value: RiotId | RiotIdProblem): value is RiotId => typeof value !== "string";

export const formatRiotId = ({ gameName, tagLine }: RiotId) => `${gameName}#${tagLine}`;

/**
 * `/summoner/Name-TAG`. A `#` would be cut from the address by the browser; a game name has no
 * hyphen, so the last one always separates the tag.
 */
export const profilePath = ({ gameName, tagLine }: RiotId) => `/summoner/${encodeURIComponent(`${gameName}-${tagLine}`)}`;

/** Reads the `[riotId]` part of a profile address. */
export function parseRiotIdSlug(encoded: string): RiotId | null {
  // Decoded here whether or not the router already did: a Riot ID has no `%`, so twice is harmless.
  let slug: string;
  try {
    slug = decodeURIComponent(encoded);
  } catch {
    return null;
  }
  const hyphen = slug.lastIndexOf("-");
  if (hyphen < 0) return null;
  const riotId = check(slug.slice(0, hyphen), slug.slice(hyphen + 1));
  return isRiotId(riotId) ? riotId : null;
}

/** Two spellings of the same player: Riot IDs ignore case. */
export const sameRiotId = (a: RiotId, b: RiotId) => formatRiotId(a).toLowerCase() === formatRiotId(b).toLowerCase();

/** Address of a player's profile, or `null` for a name the search would refuse: there is no page to link to. */
export const profileHref = (riotId: RiotId) => (isRiotId(parseRiotId(formatRiotId(riotId))) ? profilePath(riotId) : null);
