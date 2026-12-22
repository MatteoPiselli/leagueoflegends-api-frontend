import "server-only";
import { cache } from "react";
import { BackendError, backendFetch, backendPath, type BackendPath } from "@/lib/backend";
import { isBackendLeague, LEAGUES_OF } from "./leagues";
import type { BackendLeague, EsportData, LeagueKey, Match, StandingRow, Standings, Team } from "./types";

// The home page does not wait longer for a block it can do without.
const TIMEOUT_MS = 12_000;
// The backend may serve an old copy of the schedule: a match that started this long ago is no
// longer "upcoming".
const STARTED_MAX_AGE_MS = 6 * 60 * 60 * 1000;
const LIST_SIZE = 10;

type Schedule = Pick<EsportData, "upcoming" | "results"> & { leaguepedia: boolean; stale: boolean; updatedAt: string | null };

/** A failed read is an absent section, never a broken home page. */
async function read(path: BackendPath, userId: string): Promise<unknown> {
  try {
    return await backendFetch<unknown>(path, { userId, timeoutMs: TIMEOUT_MS });
  } catch (error) {
    const reason = error instanceof BackendError ? `${error.status} ${error.code}` : "unexpected error";
    console.warn(`[esport] ${path}: ${reason}`);
    return null;
  }
}

// The answers are read field by field: the backend relays a source whose format is not
// documented, and a surprise must cost one line of the block, not the page.
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function text(value: unknown, max: number): string | null {
  return typeof value === "string" && value.trim() !== "" ? value.trim().slice(0, max) : null;
}
function count(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value < 1000 ? value : null;
}
function date(value: unknown): string | null {
  return typeof value === "string" && !Number.isNaN(Date.parse(value)) ? value : null;
}
// A logo is only shown from the image host of one of the two sources, and from where that host
// keeps team logos. lolesports: the image component refuses, with an error, any address outside
// the ones allowed in next.config.ts, and any SVG; its logos are written in http and asked in
// https. Leaguepedia: a thumbnail of a wiki file, with the version of the file as only parameter.
const WIKI_IMAGES = "static.wikia.nocookie.net";
const LOGO_PATHS: Record<string, RegExp> = {
  "static.lolesports.com": /^\/teams\/[^/\\]+\.(?:png|jpe?g|webp)$/i,
  [WIKI_IMAGES]:
    /^\/lolesports_gamepedia_en\/images\/[0-9a-f]\/[0-9a-f]{2}\/[^/\\]+\.(?:png|jpe?g|webp)\/revision\/latest\/scale-to-width-down\/\d{1,4}$/i,
};
function logo(value: unknown): string | null {
  if (typeof value !== "string" || !URL.canParse(value)) return null;
  const { protocol, hostname, pathname, searchParams } = new URL(value);
  // Outside http(s), a backslash is kept as is and would become a path separator once in https.
  if ((protocol !== "http:" && protocol !== "https:") || !Object.hasOwn(LOGO_PATHS, hostname)) return null;
  if (!LOGO_PATHS[hostname]?.test(pathname)) return null;
  const version = hostname === WIKI_IMAGES ? searchParams.get("cb") : null;
  return `https://${hostname}${pathname}${version && /^\d{1,20}$/.test(version) ? `?cb=${version}` : ""}`;
}
function list<T>(value: unknown, readOne: (item: unknown) => T | null): T[] {
  return Array.isArray(value) ? value.map(readOne).filter((item) => item !== null) : [];
}

function readTeam(value: unknown): Team | null {
  if (!isRecord(value)) return null;
  const name = text(value.name, 60);
  if (!name) return null;
  const outcome = value.outcome === "win" || value.outcome === "loss" ? value.outcome : null;
  return { name, code: text(value.code, 5), image: logo(value.image), gameWins: count(value.gameWins), outcome };
}

function readMatch(value: unknown): Match | null {
  if (!isRecord(value) || !isBackendLeague(value.league) || !Array.isArray(value.teams)) return null;
  const id = text(value.id, 80);
  const startTime = date(value.startTime);
  const [first, second] = value.teams.map(readTeam);
  if (!id || !startTime || !first || !second || value.teams.length !== 2) return null;
  return { id, league: value.league, startTime, bestOf: count(value.bestOf) || null, teams: [first, second] };
}

function readSchedule(value: unknown): Schedule | null {
  if (!isRecord(value)) return null;
  return {
    upcoming: list(value.upcoming, readMatch),
    results: list(value.results, readMatch),
    leaguepedia: value.source === "leaguepedia",
    stale: value.stale === true,
    updatedAt: date(value.updatedAt),
  };
}

function readRow(value: unknown): StandingRow | null {
  if (!isRecord(value)) return null;
  const name = text(value.name, 60);
  const rank = count(value.rank);
  if (!name || rank === null) return null;
  return { rank, name, code: text(value.code, 5), image: logo(value.image), wins: count(value.wins) ?? 0, losses: count(value.losses) ?? 0 };
}

function readStandings(league: BackendLeague, value: unknown): Standings | null {
  const rows = isRecord(value) ? list(value.rows, readRow) : [];
  return rows.length > 0 ? { league, rows } : null;
}

const byStart = (a: Match, b: Match) => Date.parse(a.startTime) - Date.parse(b.startTime);

/**
 * Matches and standings of one entry of the picker, or null when no schedule answers.
 * Live matches and standings are a bonus: without them the block shows the schedule alone.
 * Live matches come from their own route, which the backend refreshes every minute.
 */
export const getEsport = cache(async (league: LeagueKey, userId: string): Promise<EsportData | null> => {
  const leagues = LEAGUES_OF[league];
  const [scheduleAnswers, standingsAnswers, liveAnswer] = await Promise.all([
    Promise.all(leagues.map((one) => read(backendPath`/api/esport/${one}/schedule`, userId))),
    Promise.all(leagues.map((one) => read(backendPath`/api/esport/${one}/standings`, userId))),
    read(backendPath`/api/esport/live`, userId),
  ]);

  const schedules = scheduleAnswers.map(readSchedule).filter((schedule) => schedule !== null);
  if (schedules.length === 0) return null;

  const staleDates = schedules.flatMap((schedule) => (schedule.stale && schedule.updatedAt ? [schedule.updatedAt] : []));
  const live = isRecord(liveAnswer) ? list(liveAnswer.events, readMatch) : [];
  const notLongAgo = Date.now() - STARTED_MAX_AGE_MS;
  return {
    live: live.filter((match) => leagues.includes(match.league)),
    upcoming: schedules
      .flatMap((schedule) => schedule.upcoming)
      .filter((match) => Date.parse(match.startTime) > notLongAgo)
      .sort(byStart)
      .slice(0, LIST_SIZE),
    results: schedules.flatMap((schedule) => schedule.results).sort((a, b) => byStart(b, a)).slice(0, LIST_SIZE),
    standings: leagues.flatMap((one, index) => readStandings(one, standingsAnswers[index]) ?? []),
    leaguepedia: schedules.some((schedule) => schedule.leaguepedia),
    staleSince: staleDates.sort()[0] ?? null,
  };
});
