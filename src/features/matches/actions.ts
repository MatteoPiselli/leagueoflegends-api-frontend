"use server";

import { BackendError, backendFetch, backendPath } from "@/lib/backend";
import { isRecord } from "@/lib/read";
import { requireUser } from "@/lib/session";
import { MATCH_ID, readRanks, type MatchRanks } from "./types";

/** Most players a match with a detail has: two teams of five. */
const MAX_PLAYERS = 10;

/**
 * The rank of each player of a match, in the order of its players. The backend reads them from
 * Riot the first time the detail of a match is opened, then keeps them with the match: they are
 * the ranks of that day, as close to the ranks of the game as Riot allows. `null` when they
 * cannot be read: the detail stays without them, and opening it again asks once more.
 * Both arguments come from the browser and are checked again here.
 */
export async function readMatchRanks(matchId: string, players: number): Promise<MatchRanks | null> {
  const { userId } = await requireUser();
  if (typeof matchId !== "string" || !MATCH_ID.test(matchId) || !Number.isInteger(players) || players < 1 || players > MAX_PLAYERS) return null;
  try {
    const answer = await backendFetch<unknown>(backendPath`/api/matches/${matchId}/ranks`, { userId });
    const ranks = isRecord(answer) ? readRanks(answer.ranks, players) : null;
    if (!ranks) console.error("Match ranks read failed: unexpected answer from the backend");
    return ranks;
  } catch (error) {
    if (!(error instanceof BackendError)) throw error;
    console.error(`Match ranks read failed: ${error.status} ${error.code}`);
    return null;
  }
}
