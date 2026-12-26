import "server-only";
import { BackendError } from "@/lib/backend";
import { type DiscordIdentity, checkSignIn, requestAccess } from "@/features/auth/access";
import { accessPath, unavailablePath } from "@/features/auth/routes";

/**
 * Decides what happens once Discord has confirmed who is signing in: `true`
 * opens the session, a path sends the person there without a session.
 */
export async function decideSignIn(identity: DiscordIdentity): Promise<true | string> {
  try {
    const access = await checkSignIn(identity);
    if (access.allowed) return true;
    return accessPath(await requestAccess(identity));
  } catch (error) {
    // Kept for the logs, without the identity: a wrong token and a stopped backend look the same on screen.
    const detail = error instanceof BackendError ? `${error.status} ${error.code}` : "unexpected error";
    console.error(`Sign-in access check failed: ${detail}`);
    return unavailablePath;
  }
}
