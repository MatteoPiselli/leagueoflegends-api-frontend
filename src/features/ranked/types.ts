import { isCount, isRecord } from "@/lib/read";

const TIERS = ["IRON", "BRONZE", "SILVER", "GOLD", "PLATINUM", "EMERALD", "DIAMOND", "MASTER", "GRANDMASTER", "CHALLENGER"] as const;
export type Tier = (typeof TIERS)[number];
/** Master and above have no division to show. */
const APEX: readonly Tier[] = ["MASTER", "GRANDMASTER", "CHALLENGER"];

const DIVISIONS = { I: 1, II: 2, III: 3, IV: 4 } as const;
export type Division = keyof typeof DIVISIONS;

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

/** `IV` → 4, for the rank badge. */
export const divisionNumber = (division: Division) => DIVISIONS[division];

function readEntry(value: unknown): RankedEntry | null | undefined {
  if (value === null) return null;
  if (!isRecord(value)) return undefined;
  const { tier, division, lp, wins, losses } = value;
  if (!TIERS.includes(tier as Tier) || !(typeof division === "string" && division in DIVISIONS)) return undefined;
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
