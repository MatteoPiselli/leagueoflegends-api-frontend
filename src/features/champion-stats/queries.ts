import "server-only";
import { cache } from "react";
import { backendPath } from "@/lib/backend";
import { readBackend } from "@/lib/backend-read";
import type { Queue } from "@/lib/queues";
import { readChampionStats } from "./types";

// Asked after the insights, which already had Riot serve these matches. The player (15 s),
// the insights (25 s) and this read follow one another within the 60 s of the page.
const TIMEOUT_MS = 15_000;

/** Stats per champion over the last 20 matches of a queue, or the last 40 of all of them, or why they cannot be shown. */
export const getChampionStats = cache((puuid: string, queue: Queue, userId: string) =>
  readBackend("Champion stats", backendPath`/api/summoners/${puuid}/champion-stats?queue=${queue}`, readChampionStats, { userId, timeoutMs: TIMEOUT_MS }),
);
