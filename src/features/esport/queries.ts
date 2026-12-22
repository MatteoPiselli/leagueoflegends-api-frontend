import "server-only";
import { cache } from "react";
import { BackendError, backendFetch, backendPath, type BackendPath } from "@/lib/backend";
import { isBackendLeague, LEAGUES_OF } from "./leagues";
import type { EsportData, LeagueKey, Match, Team } from "./types";

// The home page does not wait longer for a block it can do without.
const TIMEOUT_MS = 12_000;
// The backend may serve an old copy of the schedule: a match that started this long ago is no
// longer "upcoming".
const STARTED_MAX_AGE_MS = 6 * 60 * 60 * 1000;
const LIST_SIZE = 10;

type Schedule = Pick<EsportData, "upcoming" | "results"> & { stale: boolean; updatedAt: string | null };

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

// The answers are read field by field: the backend relays a wiki anyone can edit, and a surprise must cost one line of the block, not the page.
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
// A logo is only shown when it is a thumbnail of a file of the wiki, on its image host, with the
// version of the file as only parameter: the address goes to the browser as it is.
const WIKI_IMAGES = "static.wikia.nocookie.net";
const WIKI_THUMBNAIL =
  /^\/lolesports_gamepedia_en\/images\/[0-9a-f]\/[0-9a-f]{2}\/[^/\\]+\.(?:png|jpe?g|webp)\/revision\/latest\/scale-to-width-down\/\d{1,4}$/i;
function logo(value: unknown): string | null {
  if (typeof value !== "string" || !URL.canParse(value)) return null;
  const { protocol, hostname, pathname, searchParams } = new URL(value);
  // Outside http(s), a backslash is kept as is and would become a path separator once in https.
  if ((protocol !== "http:" && protocol !== "https:") || hostname !== WIKI_IMAGES || !WIKI_THUMBNAIL.test(pathname)) return null;
  const version = searchParams.get("cb");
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
    stale: value.stale === true,
    updatedAt: date(value.updatedAt),
  };
}

const byStart = (a: Match, b: Match) => Date.parse(a.startTime) - Date.parse(b.startTime);

/** Matches of one entry of the picker, or null when no schedule answers. */
export const getEsport = cache(async (league: LeagueKey, userId: string): Promise<EsportData | null> => {
  const answers = await Promise.all(LEAGUES_OF[league].map((one) => read(backendPath`/api/esport/${one}/schedule`, userId)));
  const schedules = answers.map(readSchedule).filter((schedule) => schedule !== null);
  if (schedules.length === 0) return null;

  const staleDates = schedules.flatMap((schedule) => (schedule.stale && schedule.updatedAt ? [schedule.updatedAt] : []));
  const notLongAgo = Date.now() - STARTED_MAX_AGE_MS;
  return {
    upcoming: schedules
      .flatMap((schedule) => schedule.upcoming)
      .filter((match) => Date.parse(match.startTime) > notLongAgo)
      .sort(byStart)
      .slice(0, LIST_SIZE),
    results: schedules.flatMap((schedule) => schedule.results).sort((a, b) => byStart(b, a)).slice(0, LIST_SIZE),
    staleSince: staleDates.sort()[0] ?? null,
  };
});
