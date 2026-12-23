// What a profile shows of the matches: the queue, how many of them, and the one a link opens. All live in the address, so they survive a reload and can be shared.

export const QUEUES = ["all", "solo", "flex", "normal"] as const;
export type Queue = (typeof QUEUES)[number];
export const DEFAULT_QUEUE: Queue = "all";
/** Query parameter of the profile page that carries the chosen queue. */
export const QUEUE_PARAM = "file";

/** The queue asked for in the address; all of them when there is none or it is unknown. */
export function queueFromParam(value: string | string[] | undefined): Queue {
  return QUEUES.includes(value as Queue) ? (value as Queue) : DEFAULT_QUEUE;
}

/** Query parameter of the profile page that carries the length of the list of matches. */
export const MATCHES_PARAM = "matchs";
export const DEFAULT_MATCHES = 20;
/** One more page of matches: small, because each new match is a call to Riot. */
export const MATCHES_STEP = 10;
export const MAX_MATCHES = 100;

/** The length asked for in the address, as a whole number of steps between the default and the most; the default for anything else. */
export function matchesFromParam(value: string | string[] | undefined): number {
  if (typeof value !== "string" || !/^\d{1,3}$/.test(value)) return DEFAULT_MATCHES;
  const steps = Math.floor((Number(value) - DEFAULT_MATCHES) / MATCHES_STEP);
  return Math.min(MAX_MATCHES, DEFAULT_MATCHES + Math.max(0, steps) * MATCHES_STEP);
}

/**
 * `path` is a page address without a query, e.g. the one `profilePath` builds. Another queue
 * starts again from the default length: `matches` is only given to lengthen the list shown.
 */
export function queueHref(path: string, queue: Queue, matches = DEFAULT_MATCHES): string {
  const query = new URLSearchParams();
  if (queue !== DEFAULT_QUEUE) query.set(QUEUE_PARAM, queue);
  if (matches !== DEFAULT_MATCHES) query.set(MATCHES_PARAM, String(matches));
  return query.size > 0 ? `${path}?${query.toString()}` : path;
}

/** Query parameter of the profile page that carries the match a link opens. */
export const MATCH_PARAM = "match";

/** The match asked for in the address, when it has the shape of an EUW match id (the backend's rule). */
export function matchFromParam(value: string | string[] | undefined): string | null {
  return typeof value === "string" && /^EUW1_\d{1,15}$/.test(value) ? value : null;
}

/** The link to a match: the profile, with this match open. `path` is a page address without a query. */
export function matchHref(path: string, matchId: string): string {
  return `${path}?${new URLSearchParams({ [MATCH_PARAM]: matchId }).toString()}`;
}
