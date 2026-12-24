import { readRank, type Rank } from "@/lib/rank";
import { isAmount, isCount, isRecord, readList } from "@/lib/read";

/** An EUW match id, the backend's rule. */
export const MATCH_ID = /^EUW1_\d{1,15}$/;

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
  /** Everyone in the match, for its detail; `null` when one of them cannot be read: the row stays, without a detail. */
  players: MatchPlayer[] | null;
  /** The ranks the backend keeps with the match, once its detail was opened; `null` before that. */
  ranks: MatchRanks | null;
};

/** The rank of each player of a match, in the order of its players; `null` for one without a rank in the queue. */
export type MatchRanks = (Rank | null)[];

/** What a match says of one player: the row shows it for the player of the profile, the detail for all of them. */
type PlayerStats = Pick<MatchRow, "win" | "championId" | "championName" | "kills" | "deaths" | "assists" | "cs" | "visionScore" | "items">;

/** One of the players of a match, as its detail shows them. */
export type MatchPlayer = PlayerStats & {
  puuid: string;
  gameName: string;
  tagLine: string;
  /** 100 for the blue side, 200 for the red one. */
  teamId: number;
  /** The post Riot gives the player (`TOP`, `JUNGLE`…); empty in a mode without posts. */
  position: string;
  gold: number;
  damageToChampions: number;
  /** Riot's ids of the two summoner spells. */
  summonerSpells: [number, number];
  /** Riot's ids of the keystone and of the second rune tree; 0 in a mode without runes. */
  keystone: number;
  secondaryStyle: number;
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

function readStats(player: Record<string, unknown>): PlayerStats | null {
  const { win, championId, championName, kills, deaths, assists, cs, visionScore, items } = player;
  if (typeof win !== "boolean" || !isCount(championId) || typeof championName !== "string") return null;
  if (!isCount(kills) || !isCount(deaths) || !isCount(assists) || !isCount(cs) || !isCount(visionScore)) return null;
  // An item goes into an image address: whole numbers only.
  if (!Array.isArray(items) || items.length !== ITEM_SLOTS || !items.every(isCount)) return null;
  return { win, championId, championName, kills, deaths, assists, cs, visionScore, items };
}

function readPlayer(value: unknown): MatchPlayer | null {
  if (!isRecord(value)) return null;
  const stats = readStats(value);
  if (!stats) return null;
  const { puuid, gameName, tagLine, teamId, position, gold, damageToChampions, summonerSpells, keystone, secondaryStyle } = value;
  if (typeof puuid !== "string" || typeof gameName !== "string" || typeof tagLine !== "string") return null;
  if (!isCount(teamId) || !isCount(gold) || !isCount(damageToChampions) || !isCount(keystone) || !isCount(secondaryStyle)) return null;
  const [firstSpell, secondSpell]: unknown[] = Array.isArray(summonerSpells) ? summonerSpells : [];
  if (!isCount(firstSpell) || !isCount(secondSpell)) return null;
  return { ...stats, puuid, gameName, tagLine, teamId, position: typeof position === "string" ? position : "", gold, damageToChampions, summonerSpells: [firstSpell, secondSpell], keystone, secondaryStyle };
}

/** The ranks of the `players` of a match, or `null` when they are missing, or not one for each player. */
export function readRanks(value: unknown, players: number): MatchRanks | null {
  if (!Array.isArray(value) || value.length !== players) return null;
  const ranks: MatchRanks = [];
  for (const item of value) {
    const rank = isRecord(item) ? readRank(item.tier, item.division) : null;
    // Something that is neither a rank nor "no rank" spoils the whole list: better none than a wrong one.
    if (item !== null && !rank) return null;
    ranks.push(rank);
  }
  return ranks;
}

/** A match of the backend as its row shows it; "absent" when the player is not in it: there would be nothing of theirs to show. */
function readMatch(value: unknown, puuid: string): MatchRow | "absent" | null {
  if (!isRecord(value)) return null;
  const { matchId, queueId, endedAt, durationSeconds, remake, participants, lpChange, ranks } = value;
  if (typeof matchId !== "string" || !isCount(queueId) || typeof endedAt !== "string" || Number.isNaN(Date.parse(endedAt))) return null;
  if (!isAmount(durationSeconds) || typeof remake !== "boolean" || !Array.isArray(participants)) return null;
  const player: unknown = participants.find((participant) => isRecord(participant) && participant.puuid === puuid);
  if (!isRecord(player)) return "absent";
  const stats = readStats(player);
  if (!stats) return null;
  // The detail is an extra: a player that cannot be read takes it away, not the row.
  const players = readList(participants, readPlayer);
  return {
    matchId,
    queueId,
    endedAt,
    durationSeconds,
    remake,
    lpChange: Number.isSafeInteger(lpChange) ? (lpChange as number) : null,
    ...stats,
    players,
    ranks: players ? readRanks(ranks, players.length) : null,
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
