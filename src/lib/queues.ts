// What a profile shows: the queue of its matches, how many of them and, on a phone, which tab. All three live in the address, so they survive a reload and can be shared.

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

/** The panels of a profile on a phone, one at a time. A wide screen shows them all. */
export const TABS = ["matchs", "champions", "maitrises"] as const;
export type ProfileTab = (typeof TABS)[number];
export const DEFAULT_TAB: ProfileTab = "matchs";
/** Query parameter of the profile page that carries the open tab. */
export const TAB_PARAM = "onglet";

/** The tab asked for in the address; the matches when there is none or it is unknown. */
export function tabFromParam(value: string | string[] | undefined): ProfileTab {
  return TABS.includes(value as ProfileTab) ? (value as ProfileTab) : DEFAULT_TAB;
}

/** What the address of a profile carries. A default is left out of it. */
export type ProfileView = { queue: Queue; tab: ProfileTab; matches?: number };

/**
 * `path` is a page address without a query, e.g. the one `profilePath` builds. A link to another
 * queue leaves `matches` out, to start again from the default length.
 */
export function profileHref(path: string, { queue, tab, matches = DEFAULT_MATCHES }: ProfileView): string {
  const query = new URLSearchParams();
  if (queue !== DEFAULT_QUEUE) query.set(QUEUE_PARAM, queue);
  if (matches !== DEFAULT_MATCHES) query.set(MATCHES_PARAM, String(matches));
  if (tab !== DEFAULT_TAB) query.set(TAB_PARAM, tab);
  return query.size > 0 ? `${path}?${query.toString()}` : path;
}
