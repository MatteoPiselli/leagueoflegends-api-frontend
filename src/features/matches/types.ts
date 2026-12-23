import { isAmount, isCount, isRecord } from "@/lib/read";

/** One match as its row shows it: the game, and what the player of the profile did in it. */
export type MatchRow = {
  matchId: string;
  /** Riot's id of the queue, e.g. 420 for Solo/Duo. */
  queueId: number;
  /** ISO date. */
  endedAt: string;
  durationSeconds: number;
  /** Ended in the first minutes: nobody won or lost. */
  remake: boolean;
  win: boolean;
  /** LP won or lost, only when the backend is sure of it. */
  lpChange: number | null;
  /** Numeric key of the champion. */
  championId: number;
  /** As the match names it: close to the Data Dragon id, not always equal to it. */
  championName: string;
  kills: number;
  deaths: number;
  assists: number;
  cs: number;
  visionScore: number;
  /** Seven slots, the trinket last; 0 for an empty one. */
  items: number[];
};

/** Ranked matches that two readings of the player's LP enclose, with the LP they moved together. */
export type LpGroup = {
  matchIds: string[];
  lpChange: number;
};

/** The newest matches of a queue, as many as were asked for or as the backend could afford. */
export type MatchPage = {
  matches: MatchRow[];
  /** A match alone between two readings is a group of one, and has its `lpChange` too. */
  lpGroups: LpGroup[];
  /** Older matches exist that a longer list would show. */
  hasMore: boolean;
};

const ITEM_SLOTS = 7;

function readMatch(value: unknown, puuid: string): MatchRow | "absent" | null {
  if (!isRecord(value)) return null;
  const { matchId, queueId, endedAt, durationSeconds, remake, participants, lpChange } = value;
  if (typeof matchId !== "string" || !isCount(queueId) || typeof endedAt !== "string" || Number.isNaN(Date.parse(endedAt))) return null;
  if (!isAmount(durationSeconds) || typeof remake !== "boolean" || !Array.isArray(participants)) return null;
  const player: unknown = participants.find((participant) => isRecord(participant) && participant.puuid === puuid);
  if (!isRecord(player)) return "absent";
  const { win, championId, championName, kills, deaths, assists, cs, visionScore, items } = player;
  if (typeof win !== "boolean" || !isCount(championId) || typeof championName !== "string") return null;
  if (!isCount(kills) || !isCount(deaths) || !isCount(assists) || !isCount(cs) || !isCount(visionScore)) return null;
  // An item goes into an image address: whole numbers only.
  if (!Array.isArray(items) || items.length !== ITEM_SLOTS || !items.every(isCount)) return null;
  return {
    matchId,
    queueId,
    endedAt,
    durationSeconds,
    remake,
    win,
    lpChange: Number.isSafeInteger(lpChange) ? (lpChange as number) : null,
    championId,
    championName,
    kills,
    deaths,
    assists,
    cs,
    visionScore,
    items,
  };
}

function readLpGroup(value: unknown): LpGroup | null {
  if (!isRecord(value)) return null;
  const { matchIds, lpChange } = value;
  if (!Array.isArray(matchIds) || matchIds.length === 0 || !matchIds.every((id) => typeof id === "string")) return null;
  return Number.isSafeInteger(lpChange) ? { matchIds: matchIds as string[], lpChange: lpChange as number } : null;
}

/**
 * A backend answer is only shown once it has the shape of a list of matches. A match the player
 * is not found in is left out: there would be nothing of theirs to show.
 */
export function readMatches(value: unknown, puuid: string): MatchPage | null {
  if (!isRecord(value) || !Array.isArray(value.matches)) return null;
  const rows: MatchRow[] = [];
  for (const item of value.matches) {
    const row = readMatch(item, puuid);
    if (row === null) return null;
    if (row !== "absent") rows.push(row);
  }
  // The LP of a day is a detail: a group that cannot be read is left out, the matches stay.
  const groups = Array.isArray(value.lpGroups) ? value.lpGroups.map(readLpGroup).filter((group) => group !== null) : [];
  // A backend that does not say so yet has nothing more to offer.
  return { matches: rows, lpGroups: groups, hasMore: value.hasMore === true };
}
