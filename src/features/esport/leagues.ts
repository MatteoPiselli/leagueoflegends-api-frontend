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

const WIKI_IMAGE_ROOT = "https://static.wikia.nocookie.net/lolesports_gamepedia_en/images";
// 48 px: twice the 20 px shown, and a width the host is known to serve for every one of them.
const wikiIcon = (file: string) => `${WIKI_IMAGE_ROOT}/${file}/revision/latest/scale-to-width-down/48`;

/**
 * Emblems of the leagues, on Leaguepedia (the folders are the first characters of the MD5 of the
 * file name). The wiki has no rule for naming them, so they are listed here rather than looked up;
 * a file renamed there leaves the button with its name alone.
 */
export const LEAGUE_ICONS: Record<Exclude<LeagueKey, "international">, string> = {
  lec: wikiIcon("3/3b/LoL_EMEA_Championshiplogo_square.png"),
  lcs: wikiIcon("9/98/LCS2021_logo.png"),
  lck: wikiIcon("f/f8/LCK_2021_logo.png"),
  lpl: wikiIcon("a/a8/LPL_2020_square.png"),
  lcp: wikiIcon("a/a7/League_of_Legends_Championship_Pacificlogo_square.png"),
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
