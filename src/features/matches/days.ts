import { parisDay } from "@/lib/dates";
import type { MatchRow } from "./types";

/** The matches that ended on one day, with what the day adds up to. */
export type MatchDay = {
  /** "2026-12-23", in French time. */
  date: string;
  /** A remake counts in neither. */
  wins: number;
  losses: number;
  matches: MatchRow[];
};

/** Groups matches by the day they ended on in France. The order of the list is kept: newest first. */
export function groupByDay(matches: MatchRow[]): MatchDay[] {
  const days: MatchDay[] = [];
  for (const match of matches) {
    const date = parisDay(match.endedAt);
    let day = days.at(-1);
    if (day?.date !== date) {
      day = { date, wins: 0, losses: 0, matches: [] };
      days.push(day);
    }
    day.matches.push(match);
    if (!match.remake) day[match.win ? "wins" : "losses"] += 1;
  }
  return days;
}
