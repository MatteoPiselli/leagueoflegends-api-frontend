import "server-only";
import { cache } from "react";
import { backendFetch, backendPath } from "@/lib/backend";
import type { AccessEntry, PendingRequest } from "./types";

// The backend already checks avatars when they come in. Checked again here because the image
// component refuses, with an error, any address outside the ones allowed in next.config.ts.
// Same rule as the backend's.
const DISCORD_AVATAR =
  /^https:\/\/cdn\.discordapp\.com\/(?:avatars\/\d{17,20}\/[\w-]+|embed\/avatars\/\d{1,2})\.(?:png|webp|gif|jpg)(?:\?size=\d{2,4})?$/;
const avatar = (url: unknown) => (typeof url === "string" && DISCORD_AVATAR.test(url) ? url : null);

type RawRequest = { id: string; username: string; avatarUrl: string | null; requestedAt: string };
type RawEntry = { id: string; label: string; username: string | null; avatarUrl: string | null; expiresAt: string | null; expired: boolean };

/** Requests waiting for the owner's answer, the most recent first. */
export const getPendingRequests = cache(async (userId: string): Promise<{ requests: PendingRequest[]; full: boolean }> => {
  const data = await backendFetch<{ requests: RawRequest[]; full: boolean }>(backendPath`/internal/access/requests`, { userId });
  return {
    requests: data.requests.map(({ id, username, avatarUrl, requestedAt }) => ({ id, username, avatarUrl: avatar(avatarUrl), requestedAt })),
    full: data.full === true,
  };
});

/** People on the access list, expired ones included, the most recent first. */
export const getAccessEntries = cache(async (userId: string): Promise<AccessEntry[]> => {
  const entries = await backendFetch<RawEntry[]>(backendPath`/internal/access/entries`, { userId });
  return entries.map(({ id, label, username, avatarUrl, expiresAt, expired }) => ({
    id,
    name: username ?? label,
    avatarUrl: avatar(avatarUrl),
    expiresAt,
    expired: expired === true,
  }));
});
