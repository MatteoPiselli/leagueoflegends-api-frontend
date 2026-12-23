"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { BackendError, backendFetch, backendPath } from "@/lib/backend";
import { fr } from "@/lib/i18n/fr";
import { profilePath, sameRiotId } from "@/lib/riot-id";
import { requireUser } from "@/lib/session";
import { problemOf } from "./queries";
import { PUUID, REFRESH_MIN_MS, readSummoner, type RefreshState } from "./types";

// A first refresh reads up to four lists of matches from Riot. The page's `maxDuration` (60 s)
// must also hold the access check before this call and the redraw of the page after it.
const REFRESH_TIMEOUT_MS = 40_000;

const failed = (message: string): RefreshState => ({ message, failed: true });

const field = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};

/**
 * Has the backend read the player from Riot again, then shows the page with what it found.
 * The form carries the player's PUUID, and the Riot ID and date the page shows. All come back
 * from the browser: the PUUID is checked again, the others only serve a comparison.
 */
export async function refreshProfile(_previous: RefreshState, form: FormData): Promise<RefreshState> {
  const { userId } = await requireUser();
  const puuid = field(form, "puuid");
  if (!PUUID.test(puuid)) return failed(fr.profile.refresh.failed);
  const shown = { gameName: field(form, "gameName"), tagLine: field(form, "tagLine") };

  let answer: { summoner?: unknown } | undefined;
  try {
    answer = await backendFetch<{ summoner?: unknown } | undefined>(backendPath`/api/summoners/${puuid}/refresh`, {
      method: "POST",
      userId,
      timeoutMs: REFRESH_TIMEOUT_MS,
    });
  } catch (error) {
    if (!(error instanceof BackendError)) throw error;
    console.error(`Profile refresh failed: ${error.status} ${error.code}`);
    // What Riot already gave was saved by the backend: show it.
    refresh();
    return failed(fr.profile.refresh.problems[problemOf(error)]);
  }

  const summoner = readSummoner(answer?.summoner);
  if (!summoner) {
    console.error("Profile refresh failed: unexpected answer from the backend");
    refresh();
    return failed(fr.profile.refresh.failed);
  }

  // A player who changed their Riot ID: the address follows.
  if (!sameRiotId(shown, summoner)) {
    redirect(profilePath(summoner));
  }
  refresh();

  // Read less than two minutes ago, the player comes back as the backend had them: same date.
  // Their ranks and matches, which have their own two minutes, may still have been read again.
  if (summoner.updatedAt === field(form, "updatedAt")) {
    const wait = REFRESH_MIN_MS - (Date.now() - Date.parse(summoner.updatedAt));
    // The backend's clock may run a little apart from this server's: never "0 min", never "3 min".
    const minutes = Math.min(Math.max(Math.ceil(wait / 60_000), 1), REFRESH_MIN_MS / 60_000);
    return { message: fr.profile.refresh.tooSoon(minutes), failed: false };
  }
  return { message: null, failed: false };
}
