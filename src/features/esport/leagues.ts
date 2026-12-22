import { BACKEND_LEAGUES, LEAGUE_KEYS, type BackendLeague, type LeagueKey } from "./types";

export const DEFAULT_LEAGUE: LeagueKey = "lec";
/** Query parameter of the home page that carries the chosen league. */
export const LEAGUE_PARAM = "ligue";

export const LEAGUES_OF: Record<LeagueKey, BackendLeague[]> = {
  lec: ["lec"],
  lcs: ["lcs"],
  lck: ["lck"],
  lpl: ["lpl"],
  lcp: ["lcp"],
  international: ["worlds", "msi", "first_stand", "ewc"],
};

export function isBackendLeague(value: unknown): value is BackendLeague {
  return BACKEND_LEAGUES.includes(value as BackendLeague);
}

/** The league asked for in the address, or null when there is none or it is unknown. */
export function leagueFromParam(value: string | string[] | undefined): LeagueKey | null {
  return LEAGUE_KEYS.includes(value as LeagueKey) ? (value as LeagueKey) : null;
}

export function leagueHref(league: LeagueKey): string {
  return league === DEFAULT_LEAGUE ? "/" : `/?${LEAGUE_PARAM}=${league}`;
}
