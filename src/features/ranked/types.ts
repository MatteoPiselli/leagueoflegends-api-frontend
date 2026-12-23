import { isCount, isRecord } from "@/lib/read";

const TIERS = ["IRON", "BRONZE", "SILVER", "GOLD", "PLATINUM", "EMERALD", "DIAMOND", "MASTER", "GRANDMASTER", "CHALLENGER"] as const;
export type Tier = (typeof TIERS)[number];
/** Master and above have no division to show. */
const APEX: readonly Tier[] = ["MASTER", "GRANDMASTER", "CHALLENGER"];

const DIVISIONS = ["I", "II", "III", "IV"] as const;
export type Division = (typeof DIVISIONS)[number];

/** The rank of a player in one ranked queue, over the whole season. */
export type RankedEntry = {
  tier: Tier;
  /** `null` for Master and above. */
  division: Division | null;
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
  if (!TIERS.includes(tier as Tier) || !DIVISIONS.includes(division as Division)) return undefined;
  if (!isCount(lp) || !isCount(wins) || !isCount(losses)) return undefined;
  return { tier: tier as Tier, division: APEX.includes(tier as Tier) ? null : (division as Division), lp, wins, losses };
}

/** A backend answer is only shown once it has the shape of a ranking. */
export function readRanked(value: unknown): Ranked | null {
  if (!isRecord(value)) return null;
  const solo = readEntry(value.solo);
  const flex = readEntry(value.flex);
  return solo === undefined || flex === undefined ? null : { solo, flex };
}
