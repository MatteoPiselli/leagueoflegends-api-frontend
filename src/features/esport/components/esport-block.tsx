import { useId, type ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { formatHour, formatShortDay, formatWeekDay } from "@/lib/dates";
import { fr } from "@/lib/i18n/fr";
import { DEFAULT_LEAGUE } from "../leagues";
import { getEsport } from "../queries";
import type { LeagueKey, Match } from "../types";
import { LeaguePicker } from "./league-picker";
import { MatchRow } from "./match-row";

const LEAGUEPEDIA_URL = "https://lol.fandom.com/";
// Upcoming matches and results side by side, one under the other when the screen is narrow.
const COLUMN = "min-w-0 flex-[1_1_420px]";

function Frame({ league, children }: { league: LeagueKey; children: ReactNode }) {
  // The loading state and the block are both in the page for a moment: no fixed id.
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="mx-auto flex w-full max-w-310 flex-col gap-5 px-4 pt-10 pb-12 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <p className="text-xs font-semibold tracking-[1px] text-brand-text uppercase">{fr.esport.kicker}</p>
          <h2 id={titleId} className="font-display text-[28px] leading-tight font-bold">
            {fr.esport.title}
          </h2>
        </div>
        <LeaguePicker current={league} />
      </div>
      {children}
    </section>
  );
}

/** Upcoming matches under the day they are played, in French time. */
function groupByDay(matches: Match[]): Array<{ day: string; matches: Match[] }> {
  const days: Array<{ day: string; matches: Match[] }> = [];
  for (const match of matches) {
    const day = formatWeekDay(match.startTime);
    const last = days.at(-1);
    if (last?.day === day) last.matches.push(match);
    else days.push({ day, matches: [match] });
  }
  return days;
}

function Upcoming({ matches }: { matches: Match[] }) {
  return (
    <Card title={fr.esport.upcoming} level={3}>
      {groupByDay(matches).map(({ day, matches: ofDay }) => (
        <div key={day} className="flex flex-col gap-2">
          <h4 className="pt-1 text-xs font-semibold text-ink-muted">{day}</h4>
          <ul className="flex flex-col gap-2">
            {ofDay.map((match) => (
              <MatchRow
                key={match.id}
                match={match}
                when={<span className="text-[13px] font-semibold text-ink-secondary">{formatHour(match.startTime)}</span>}
                middle={match.bestOf ? <span className="text-xs font-bold text-ink-muted">{fr.esport.bestOf(match.bestOf)}</span> : null}
              />
            ))}
          </ul>
        </div>
      ))}
    </Card>
  );
}

function Results({ matches }: { matches: Match[] }) {
  return (
    <Card title={fr.esport.results} level={3}>
      <ul className="flex flex-col gap-2">
        {matches.map((match) => (
          <MatchRow
            key={match.id}
            match={match}
            when={formatShortDay(match.startTime)}
            middle={
              <strong className="font-display text-[17px] font-bold">
                {fr.esport.score(match.teams[0].gameWins, match.teams[1].gameWins)}
              </strong>
            }
          />
        ))}
      </ul>
    </Card>
  );
}

/** Leaguepedia asks to be credited; the date tells when the block shows a copy it kept. */
function Notes({ staleSince }: { staleSince: string | null }) {
  return (
    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
      {staleSince ? <span>{fr.esport.staleSince(formatShortDay(staleSince), formatHour(staleSince))}</span> : null}
      <a href={LEAGUEPEDIA_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center underline hover:text-ink">
        {fr.esport.leaguepedia}
      </a>
    </p>
  );
}

/**
 * The esport block of the home page. When nothing answers it is left out, unless the visitor
 * picked the league: the picker then stays, with a line saying so, to let them pick another.
 */
export async function EsportBlock({ league, userId }: { league: LeagueKey | null; userId: string }) {
  const shown = league ?? DEFAULT_LEAGUE;
  const data = await getEsport(shown, userId);

  if (!data) {
    return league ? (
      <Frame league={shown}>
        <p className="text-ink-secondary">{fr.esport.unavailable}</p>
      </Frame>
    ) : null;
  }

  const hasMatches = data.upcoming.length > 0 || data.results.length > 0;
  return (
    <Frame league={shown}>
      {hasMatches ? (
        <div className="flex flex-wrap items-start gap-4">
          {data.upcoming.length > 0 ? (
            <div className={COLUMN}>
              <Upcoming matches={data.upcoming} />
            </div>
          ) : null}
          {data.results.length > 0 ? (
            <div className={COLUMN}>
              <Results matches={data.results} />
            </div>
          ) : null}
        </div>
      ) : (
        <p className="text-ink-secondary">{fr.esport.empty}</p>
      )}
      <Notes staleSince={data.staleSince} />
    </Frame>
  );
}

/** Shown while the block loads for the first time, the picker already there. */
export function EsportSkeleton({ league }: { league: LeagueKey | null }) {
  return (
    <Frame league={league ?? DEFAULT_LEAGUE}>
      <div role="status" className="flex flex-wrap items-start gap-4">
        <span className="sr-only">{fr.esport.loading}</span>
        <Skeleton className={cn(COLUMN, "h-80")} />
        <Skeleton className={cn(COLUMN, "h-80")} />
      </div>
    </Frame>
  );
}
