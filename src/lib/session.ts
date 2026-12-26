import "server-only";
import { cache } from "react";
import { getServerSession } from "next-auth";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { getAuthOptions } from "@/auth";
import { backendUserId, getAccess } from "@/features/auth/access";
import { ACCESS_PATH, SIGN_IN_PATH } from "@/features/auth/routes";

export type SessionUser = {
  /** Sent to the backend as `X-User-Id`. */
  userId: string;
  /** Discord username. */
  name: string;
  avatarUrl: string | null;
  owner: boolean;
};

/** The signed-in Discord account, whether or not it may still use the app. */
export const getSessionAccount = cache(async () => {
  // A session only exists for a request: without this, `next build` would try to prerender
  // the page and read secrets it does not have.
  await connection();
  const session = await getServerSession(getAuthOptions());
  const user = session?.user;
  return user?.id ? { discordId: user.id, name: user.name ?? "", avatarUrl: user.image ?? null } : null;
});

/**
 * The user of the current request. Every page and Server Action of the app calls it before
 * anything else (a layout is not enough: it does not run again on navigation). Without a
 * session it redirects to the sign-in page, without access to the access page.
 */
export const requireUser = cache(async (): Promise<SessionUser> => {
  const account = await getSessionAccount();
  if (!account) redirect(SIGN_IN_PATH);
  const access = await getAccess(account.discordId);
  if (!access.allowed) redirect(ACCESS_PATH);
  return { userId: backendUserId(account.discordId), name: account.name, avatarUrl: account.avatarUrl, owner: access.owner };
});

/**
 * The owner of the app, for the admin page and its Server Actions. Anyone else gets the
 * "not found" page: the admin page does not show that it exists.
 */
export async function requireOwner(): Promise<SessionUser> {
  const user = await requireUser();
  if (!user.owner) notFound();
  return user;
}
