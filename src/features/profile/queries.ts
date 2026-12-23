import "server-only";
import { cache } from "react";
import { BackendError, backendFetch, backendPath } from "@/lib/backend";
import { readSummoner, type ProfileProblem, type Summoner } from "./types";

/** Which message a backend error deserves. Its own words stay in the logs. */
export function problemOf(error: BackendError): ProfileProblem {
  if (error.code === "SUMMONER_NOT_FOUND") return "notFound";
  // Riot's limit, or the backend's own limit per user.
  if (error.code === "RIOT_RATE_LIMITED" || error.status === 429) return "busy";
  return "unavailable";
}

/**
 * The player with this Riot ID, or why they cannot be shown. A profile seen less than a day ago
 * comes from the backend's database, otherwise from Riot within the same call.
 */
export const getSummoner = cache(async (gameName: string, tagLine: string, userId: string): Promise<Summoner | ProfileProblem> => {
  try {
    const summoner = readSummoner(await backendFetch<unknown>(backendPath`/api/summoners/by-riot-id/${gameName}/${tagLine}`, { userId }));
    if (summoner) return summoner;
    console.error("Profile read failed: unexpected answer from the backend");
    return "unavailable";
  } catch (error) {
    if (!(error instanceof BackendError)) throw error;
    const problem = problemOf(error);
    if (problem !== "notFound") console.error(`Profile read failed: ${error.status} ${error.code}`);
    return problem;
  }
});
