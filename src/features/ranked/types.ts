import { isCount, isRecord } from "@/lib/read";
import { readRank, type Rank } from "@/lib/rank";

export type { Tier } from "@/lib/rank";

/** The rank of a player in one ranked queue, over the whole season. */
export type RankedEntry = Rank & {
  lp: number;
  wins: number;
  losses: number;
};

/** `null` for a queue the player is not placed in. */
export type Ranked = { solo: RankedEntry | null; flex: RankedEntry | null };

function readEntry(value: unknown): RankedEntry | null | undefined {
  if (value === null) return null;
  if (!isRecord(value)) return undefined;
  const { tier, division, lp, wins, losses } = value;
  const rank = readRank(tier, division);
  if (!rank || !isCount(lp) || !isCount(wins) || !isCount(losses)) return undefined;
  return { ...rank, lp, wins, losses };
}

/** A backend answer is only shown once it has the shape of a ranking. */
export function readRanked(value: unknown): Ranked | null {
  if (!isRecord(value)) return null;
  const solo = readEntry(value.solo);
  const flex = readEntry(value.flex);
  return solo === undefined || flex === undefined ? null : { solo, flex };
}
