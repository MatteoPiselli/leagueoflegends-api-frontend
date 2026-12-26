import type { BackendProblem } from "@/lib/backend";

/** A player, as the backend returns it. */
export type Summoner = {
  puuid: string;
  /** Spelled as Riot has it, which may differ in case from the address. */
  gameName: string;
  tagLine: string;
  profileIconId: number;
  summonerLevel: number;
  /** ISO date of the last time the backend read this player from Riot. */
  updatedAt: string;
};

/** Why the profile cannot be shown, when the player was looked for and not read. */
export type ProfileProblem = BackendProblem;

/** What the "Mettre à jour" button says after a click. Nothing when the profile was refreshed. */
export type RefreshState = { message: string | null; failed: boolean };

/** The backend reads a player from Riot again at most this often. */
export const REFRESH_MIN_MS = 2 * 60 * 1000;

/** Same rule as the backend's `puuidParams`. */
export const PUUID = /^[\w-]{40,100}$/;

/** A backend answer is only shown once it has the shape of a player. */
export function readSummoner(value: unknown): Summoner | null {
  if (typeof value !== "object" || value === null) return null;
  const { puuid, gameName, tagLine, profileIconId, summonerLevel, updatedAt } = value as Record<string, unknown>;
  if (typeof puuid !== "string" || !PUUID.test(puuid)) return null;
  if (typeof gameName !== "string" || typeof tagLine !== "string" || !gameName || !tagLine) return null;
  // The icon id goes into an image address.
  if (!Number.isSafeInteger(profileIconId) || (profileIconId as number) < 0) return null;
  if (!Number.isSafeInteger(summonerLevel)) return null;
  if (typeof updatedAt !== "string" || Number.isNaN(Date.parse(updatedAt))) return null;
  return { puuid, gameName, tagLine, profileIconId: profileIconId as number, summonerLevel: summonerLevel as number, updatedAt };
}
