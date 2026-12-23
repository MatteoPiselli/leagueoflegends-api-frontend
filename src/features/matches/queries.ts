import "server-only";
import { cache } from "react";
import { backendPath } from "@/lib/backend";
import { readBackend } from "@/lib/backend-read";
import type { Queue } from "@/lib/queues";
import { readMatches } from "./types";

// Asked after the insights, which already had Riot serve the first matches: the backend reads its
// database for those, and asks Riot for 20 more at most when the list is longer.
const TIMEOUT_MS = 15_000;

/** The last `count` matches of a queue, newest first, or why they cannot be shown. */
export const getMatches = cache((puuid: string, queue: Queue, count: number, userId: string) =>
  readBackend("Matches", backendPath`/api/summoners/${puuid}/matches?queue=${queue}&count=${count}`, (value) => readMatches(value, puuid), { userId, timeoutMs: TIMEOUT_MS }),
);
