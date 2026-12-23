import "server-only";
import { cache } from "react";
import { backendPath } from "@/lib/backend";
import { readBackend } from "@/lib/backend-read";
import { readMasteries } from "./types";

/** The player's 3 best champions, at most an hour old, or why they cannot be shown. */
export const getMasteries = cache((puuid: string, userId: string) => readBackend("Masteries", backendPath`/api/summoners/${puuid}/masteries`, readMasteries, { userId }));
