import { readGameStats, type GameStats } from "@/lib/game-stats";
import { isCount, isRecord, readList } from "@/lib/read";

export type ChampionStats = GameStats & {
  /** Numeric key of the champion. */
  championId: number;
  /** As the match names it: close to the Data Dragon id, not always equal to it. */
  championName: string;
};

export type ChampionStatsList = {
  /** Matches the stats are computed from, remakes left out. */
  games: number;
  /** Most played first. */
  champions: ChampionStats[];
};

function readChampion(value: unknown): ChampionStats | null {
  if (!isRecord(value)) return null;
  const stats = readGameStats(value);
  const { championId, championName } = value;
  return stats && isCount(championId) && typeof championName === "string" ? { ...stats, championId, championName } : null;
}

/** A backend answer is only shown once it has the shape of champion stats. */
export function readChampionStats(value: unknown): ChampionStatsList | null {
  if (!isRecord(value) || !isCount(value.games)) return null;
  const champions = readList(value.champions, readChampion);
  return champions && { games: value.games, champions };
}
