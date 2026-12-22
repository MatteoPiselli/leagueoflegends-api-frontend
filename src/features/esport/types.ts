/** The entries of the league picker. "international" gathers Worlds, MSI and First Stand. */
export const LEAGUE_KEYS = ["lec", "lfl", "lck", "lcs", "lcp", "international"] as const;
export type LeagueKey = (typeof LEAGUE_KEYS)[number];

/** Leagues as the backend names them. */
export const BACKEND_LEAGUES = ["lec", "lfl", "lck", "lcs", "lcp", "worlds", "msi", "first_stand"] as const;
export type BackendLeague = (typeof BACKEND_LEAGUES)[number];

export type Team = {
  name: string;
  /** Short name such as "G2". Leaguepedia has none. */
  code: string | null;
  /** Logo, on lolesports' image host. Leaguepedia has none. */
  image: string | null;
  /** Games won in the series. */
  gameWins: number | null;
  outcome: "win" | "loss" | null;
};

export type Match = {
  id: string;
  league: BackendLeague;
  /** ISO 8601, UTC. */
  startTime: string;
  bestOf: number | null;
  teams: [Team, Team];
};

export type StandingRow = { rank: number; name: string; code: string | null; image: string | null; wins: number; losses: number };
export type Standings = { league: BackendLeague; rows: StandingRow[] };

/** Everything the esport block shows for one entry of the picker. */
export type EsportData = {
  live: Match[];
  /** The soonest first. */
  upcoming: Match[];
  /** The most recent first. */
  results: Match[];
  standings: Standings[];
  /** Some of it comes from Leaguepedia, which asks to be credited. */
  leaguepedia: boolean;
  /** Set when the sources no longer answer and the backend serves what it kept: date of that copy. */
  staleSince: string | null;
};
