import { parisDay } from "@/lib/dates";
import type { MatchRow } from "./types";

/** The matches that ended on one day, with what the day adds up to. */
export type MatchDay = {
  /** "2026-12-23", in French time. */
  date: string;
  /** A remake counts in neither. */
  wins: number;
  losses: number;
  /**
   * LP won or lost over the matches listed for the day. `null` without a ranked match, or as
   * soon as one of them has no certain LP: a total that leaves a listed match out would be wrong.
   */
  lp: number | null;
  matches: MatchRow[];
};

/** Solo/Duo and Flex: the queues a match moves LP in. */
const RANKED_QUEUES = [420, 440];

function lpOf(matches: MatchRow[]): number | null {
  const ranked = matches.filter((match) => !match.remake && RANKED_QUEUES.includes(match.queueId));
  let total = 0;
  for (const { lpChange } of ranked) {
    if (lpChange === null) return null;
    total += lpChange;
  }
  return ranked.length > 0 ? total : null;
}

/** Groups matches by the day they ended on in France. The order of the list is kept: newest first. */
export function groupByDay(matches: MatchRow[]): MatchDay[] {
  const days: MatchDay[] = [];
  for (const match of matches) {
    const date = parisDay(match.endedAt);
    let day = days.at(-1);
    if (day?.date !== date) {
      day = { date, wins: 0, losses: 0, lp: null, matches: [] };
      days.push(day);
    }
    day.matches.push(match);
    if (!match.remake) day[match.win ? "wins" : "losses"] += 1;
  }
  for (const day of days) day.lp = lpOf(day.matches);
  return days;
}
