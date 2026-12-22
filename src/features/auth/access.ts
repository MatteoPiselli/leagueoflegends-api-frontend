import "server-only";
import { BackendError, backendFetch, backendPath } from "@/lib/backend";

/** What Discord confirmed at sign-in. */
export type DiscordIdentity = {
  /** Discord user ID. */
  id: string;
  /** Discord `username`, never the display name: anyone can pick a display name. */
  username: string;
  avatarUrl: string | null;
};

export type Access = {
  allowed: boolean;
  owner: boolean;
};

/** How the backend names a signed-in user (`X-User-Id`). */
export const backendUserId = (discordId: string) => `discord:${discordId}`;

// An access taken away or expired is cut within this delay.
const RECHECK_AFTER_MS = 2 * 60 * 1000;
// While the backend is down: how long before asking again, and how long a known access holds.
const RETRY_AFTER_MS = 30 * 1000;
const OUTAGE_GRACE_MS = 60 * 60 * 1000;
// A page waits for this check: fail fast and fall back rather than hold it for the default 15 s.
const CHECK_TIMEOUT_MS = 5_000;
const MAX_REMEMBERED = 500;

/**
 * Accounts known to have access, per server instance (another instance simply asks the backend
 * once more). A refusal is never kept: someone the owner has just accepted must get in at once.
 */
const remembered = new Map<string, { access: Access; confirmedAt: number; recheckAt: number }>();

function settle(discordId: string, data: { allowed: boolean; owner: boolean }, now: number): Access {
  const access: Access = { allowed: data.allowed === true, owner: data.owner === true };
  if (!access.allowed) {
    remembered.delete(discordId);
    return access;
  }
  if (remembered.size >= MAX_REMEMBERED) remembered.clear();
  remembered.set(discordId, { access, confirmedAt: now, recheckAt: now + RECHECK_AFTER_MS });
  return access;
}

/** Sign-in check. Also gives the backend the current name and avatar of a guest. */
export async function checkSignIn(identity: DiscordIdentity, now = Date.now()): Promise<Access> {
  const data = await backendFetch<Access>(backendPath`/internal/access/check`, {
    method: "POST",
    body: { type: "discord", identifier: identity.id, username: identity.username, avatarUrl: identity.avatarUrl },
    userId: backendUserId(identity.id),
  });
  return settle(identity.id, data, now);
}

/**
 * May this signed-in account still use the app? Asks the backend at most once every two minutes
 * per account. If the backend is down (5xx, timeout), an access confirmed less than an hour ago
 * holds; any other failure, or no such access, throws.
 */
export async function getAccess(discordId: string, now = Date.now()): Promise<Access> {
  const known = remembered.get(discordId);
  if (known && now < known.recheckAt) return known.access;
  try {
    const data = await backendFetch<Access>(backendPath`/internal/access/check`, {
      method: "POST",
      body: { type: "discord", identifier: discordId },
      userId: backendUserId(discordId),
      timeoutMs: CHECK_TIMEOUT_MS,
    });
    return settle(discordId, data, now);
  } catch (error) {
    const outage = error instanceof BackendError && error.status >= 500;
    if (!known || !outage || now - known.confirmedAt >= OUTAGE_GRACE_MS) {
      remembered.delete(discordId);
      throw error;
    }
    known.recheckAt = now + RETRY_AFTER_MS;
    return known.access;
  }
}

export type RequestOutcome = "sent" | "full" | "granted";

/** Files the access request of an account that is not on the list. */
export async function requestAccess(identity: DiscordIdentity): Promise<RequestOutcome> {
  try {
    const { queued } = await backendFetch<{ queued: boolean }>(backendPath`/internal/access/requests`, {
      method: "POST",
      body: { identifier: identity.id, username: identity.username, avatarUrl: identity.avatarUrl },
      userId: backendUserId(identity.id),
    });
    return queued === true ? "sent" : "full";
  } catch (error) {
    // The owner accepted between the check and the request: not a failure.
    if (error instanceof BackendError && error.code === "ACCESS_ALREADY_GRANTED") return "granted";
    throw error;
  }
}

/** For tests. */
export function forgetAccess(): void {
  remembered.clear();
}
