import { isCount, isRecord, readList } from "@/lib/read";

/** One of the player's best champions. The backend only knows the champion by its numeric key. */
export type Mastery = { championId: number; level: number; points: number };

function readMastery(value: unknown): Mastery | null {
  if (!isRecord(value)) return null;
  const { championId, level, points } = value;
  return isCount(championId) && isCount(level) && isCount(points) ? { championId, level, points } : null;
}

/** The champions of a masteries answer, best first, or `null` when it is not one. */
export function readMasteries(value: unknown): Mastery[] | null {
  return isRecord(value) ? readList(value.champions, readMastery) : null;
}
