import "server-only";
import { cache } from "react";
import { backendPath } from "@/lib/backend";
import { readBackend } from "@/lib/backend-read";
import type { Queue } from "@/lib/queues";
import { readInsights } from "./types";

// A cold read has Riot list the matches of three queues and serve up to 40 of them.
const TIMEOUT_MS = 25_000;

/** Summary, posts and teammates over the last matches of a queue, or why they cannot be shown. */
export const getInsights = cache((puuid: string, queue: Queue, userId: string) =>
  readBackend("Insights", backendPath`/api/summoners/${puuid}/insights?queue=${queue}`, readInsights, { userId, timeoutMs: TIMEOUT_MS }),
);
