export const ADMIN_PATH = "/admin";

/** How long an accepted person keeps access. Values of the `duration` field of the form. */
export const DURATIONS = ["7", "30", "90", "never"] as const;
export type Duration = (typeof DURATIONS)[number];
export const DEFAULT_DURATION: Duration = "30";

/**
 * What the admin page shows of a request or of an entry. These objects are sent to the owner's
 * browser, so the Discord ID field is left out: the ID is never displayed. It remains readable
 * inside the address of a personal avatar, which Discord builds from it.
 */
export type PendingRequest = {
  id: string;
  username: string;
  avatarUrl: string | null;
  /** ISO date. */
  requestedAt: string;
};

export type AccessEntry = {
  id: string;
  name: string;
  avatarUrl: string | null;
  /** ISO date, `null` when the access never ends. */
  expiresAt: string | null;
  expired: boolean;
};

/** Result of a form of the admin page. */
export type ActionState = {
  error: string | null;
  /** Duration chosen in a form that failed: React resets the form, this puts the choice back. */
  duration?: Duration;
};
