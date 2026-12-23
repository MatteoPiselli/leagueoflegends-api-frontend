// A rank as Riot writes it (`GOLD`, `II`), shared by the ranking cards and by the detail of a match.

import { fr } from "@/lib/i18n/fr";

export const TIERS = ["IRON", "BRONZE", "SILVER", "GOLD", "PLATINUM", "EMERALD", "DIAMOND", "MASTER", "GRANDMASTER", "CHALLENGER"] as const;
export type Tier = (typeof TIERS)[number];
/** Master and above have no division to show. */
const APEX: readonly Tier[] = ["MASTER", "GRANDMASTER", "CHALLENGER"];

const DIVISIONS = ["I", "II", "III", "IV"] as const;
type Division = (typeof DIVISIONS)[number];

export type Rank = {
  tier: Tier;
  /** `null` for Master and above. */
  division: Division | null;
};

/** A tier and a division of the backend, or `null` when they are not ones the game has. */
export function readRank(tier: unknown, division: unknown): Rank | null {
  if (!TIERS.includes(tier as Tier) || !DIVISIONS.includes(division as Division)) return null;
  return { tier: tier as Tier, division: APEX.includes(tier as Tier) ? null : (division as Division) };
}

/** "Diamant II", "Maître". */
export function rankName({ tier, division }: Rank): string {
  return `${fr.profile.ranked.tiers[tier]}${division ? ` ${division}` : ""}`;
}
