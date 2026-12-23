import "server-only";
import { cache } from "react";
import { backendPath } from "@/lib/backend";
import { readBackend } from "@/lib/backend-read";
import type { Queue } from "@/lib/queues";
import type { BackendProblem } from "@/lib/backend";
import { readMatch, readMatches, type MatchRow } from "./types";

// Asked after the insights, which already had Riot serve the first matches: the backend reads its
// database for those, and asks Riot for 20 more at most when the list is longer.
const TIMEOUT_MS = 15_000;

/** The last `count` matches of a queue, newest first, or why they cannot be shown. */
export const getMatches = cache((puuid: string, queue: Queue, count: number, userId: string) =>
  readBackend("Matches", backendPath`/api/summoners/${puuid}/matches?queue=${queue}&count=${count}`, (value) => readMatches(value, puuid), { userId, timeoutMs: TIMEOUT_MS }),
);

/**
 * One match by its id, for a link to a match that the list on screen does not hold. The backend
 * has it in its database, or asks Riot for it once. A match the player did not play is not theirs
 * to show: it reads as not found.
 */
export const getMatch = cache(async (matchId: string, puuid: string, userId: string): Promise<MatchRow | BackendProblem> => {
  const read = await readBackend(
    "Match",
    backendPath`/api/matches/${matchId}`,
    (value) => {
      const row = readMatch(value, puuid);
      return row === "absent" ? { absent: true as const } : row;
    },
    { userId },
  );
  return typeof read !== "string" && "absent" in read ? "notFound" : read;
});
