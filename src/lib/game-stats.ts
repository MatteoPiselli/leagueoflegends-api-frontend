import { isAmount, isCount } from "@/lib/read";

/** Stats over a set of games, as the backend computes them for a champion, a role or a queue. */
export type GameStats = {
  games: number;
  wins: number;
  losses: number;
  /** 0 to 100. */
  winrate: number;
  /** (kills + assists) / deaths over all the games; `null` when the player never died. */
  kda: number | null;
  csPerMinute: number;
};

export function readGameStats(value: Record<string, unknown>): GameStats | null {
  const { games, wins, losses, winrate, kda, csPerMinute } = value;
  if (!isCount(games) || !isCount(wins) || !isCount(losses)) return null;
  if (!isAmount(winrate) || winrate > 100 || !isAmount(csPerMinute)) return null;
  if (kda !== null && !isAmount(kda)) return null;
  return { games, wins, losses, winrate, kda, csPerMinute };
}
