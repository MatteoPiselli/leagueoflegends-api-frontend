import { readGameStats, type GameStats } from "@/lib/game-stats";
import { isAmount, isCount, isRecord, readList } from "@/lib/read";
import type { RiotId } from "@/lib/riot-id";

/** The five posts, in the order of the map. */
export const ROLES = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"] as const;
export type Role = (typeof ROLES)[number];

export type RoleStats = { role: Role; games: number; winrate: number };

/** A player met in the same team in several of the last matches. */
export type Teammate = RiotId & {
  puuid: string;
  /** Worn in the teammate's newest match the backend knows, whatever the queue; `null` when it knows none. */
  profileIconId: number | null;
  games: number;
  /** Games won together; the others were lost. */
  wins: number;
  winrate: number;
};

/** Views computed by the backend from the last 20 matches of a queue; "all" is Solo/Duo, Flex and Normal together. */
export type Insights = {
  summary: GameStats;
  /** Posts the player took, most played first. */
  byRole: RoleStats[];
  /** Most games together first. */
  playedWith: Teammate[];
  /** Games the teammates were counted on: up to 40 with "all", where the summary stops at 20. */
  playedWithGames: number;
};

function readRole(value: unknown): RoleStats | null {
  if (!isRecord(value)) return null;
  const { role, games, winrate } = value;
  return ROLES.includes(role as Role) && isCount(games) && isAmount(winrate) ? { role: role as Role, games, winrate } : null;
}

function readTeammate(value: unknown): Teammate | null {
  if (!isRecord(value)) return null;
  const { puuid, gameName, tagLine, profileIconId, games, wins, winrate } = value;
  if (typeof puuid !== "string" || typeof gameName !== "string" || typeof tagLine !== "string") return null;
  if (!isCount(games) || !isCount(wins) || wins > games || !isAmount(winrate)) return null;
  // The icon goes into an image address: a whole number or nothing.
  return { puuid, gameName, tagLine, profileIconId: isCount(profileIconId) ? profileIconId : null, games, wins, winrate };
}

/** A backend answer is only shown once it has the shape of insights. */
export function readInsights(value: unknown): Insights | null {
  if (!isRecord(value) || !isRecord(value.summary)) return null;
  const summary = readGameStats(value.summary);
  const byRole = readList(value.byRole, readRole);
  const playedWith = readList(value.playedWith, readTeammate);
  if (!summary || !byRole || !playedWith) return null;
  // A match can come without a name for a player: there would be no profile to link to.
  return {
    summary,
    byRole,
    playedWith: playedWith.filter(({ gameName, tagLine }) => gameName && tagLine),
    // A backend that does not send it yet counted the teammates on the games of the summary.
    // The two repositories deploy apart: to drop once the backend of `refonte` is the one in production.
    playedWithGames: isCount(value.playedWithGames) ? value.playedWithGames : summary.games,
  };
}
