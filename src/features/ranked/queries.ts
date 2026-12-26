import "server-only";
import { cache } from "react";
import { backendPath } from "@/lib/backend";
import { readBackend } from "@/lib/backend-read";
import { readRanked } from "./types";

/** Solo/Duo and Flex rank of the player, at most 10 minutes old, or why it cannot be shown. */
export const getRanked = cache((puuid: string, userId: string) => readBackend("Ranked", backendPath`/api/summoners/${puuid}/ranked`, readRanked, { userId }));
