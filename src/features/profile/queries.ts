import "server-only";
import { cache } from "react";
import { backendPath } from "@/lib/backend";
import { readBackend } from "@/lib/backend-read";
import { readSummoner, type ProfileProblem, type Summoner } from "./types";

/**
 * The player with this Riot ID, or why they cannot be shown. A profile seen less than a day ago
 * comes from the backend's database, otherwise from Riot within the same call.
 */
export const getSummoner = cache(
  (gameName: string, tagLine: string, userId: string): Promise<Summoner | ProfileProblem> =>
    readBackend("Profile", backendPath`/api/summoners/by-riot-id/${gameName}/${tagLine}`, readSummoner, { userId }),
);
