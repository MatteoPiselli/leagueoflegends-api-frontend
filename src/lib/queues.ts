// The queue filter of a profile. It lives in the address, so it survives a reload and can be shared.

export const QUEUES = ["all", "solo", "flex", "normal"] as const;
export type Queue = (typeof QUEUES)[number];
/** A queue with games of its own: every filter but "all". */
export type PlayedQueue = Exclude<Queue, "all">;

export const DEFAULT_QUEUE: Queue = "all";
/** Query parameter of the profile page that carries the chosen queue. */
export const QUEUE_PARAM = "file";

/** The queue asked for in the address; all of them when there is none or it is unknown. */
export function queueFromParam(value: string | string[] | undefined): Queue {
  return QUEUES.includes(value as Queue) ? (value as Queue) : DEFAULT_QUEUE;
}

/** `path` is a page address without a query, e.g. the one `profilePath` builds. */
export function queueHref(path: string, queue: Queue): string {
  return queue === DEFAULT_QUEUE ? path : `${path}?${QUEUE_PARAM}=${queue}`;
}
