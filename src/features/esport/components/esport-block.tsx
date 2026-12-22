import { useId, type ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatHour, formatShortDay, formatWeekDay } from "@/lib/dates";
import { fr } from "@/lib/i18n/fr";
import { DEFAULT_LEAGUE } from "../leagues";
import { getEsport } from "../queries";
import type { EsportData, LeagueKey, Match, Standings } from "../types";
import { LeaguePicker } from "./league-picker";
import { LiveBanner } from "./live-banner";
import { MatchRow } from "./match-row";
import { TeamBadge } from "./team-badge";

const LEAGUEPEDIA_URL = "https://lol.fandom.com/";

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

function StandingsCard({ standings }: { standings: Standings }) {
  return (
    <Card title={fr.esport.standings(fr.esport.leagues[standings.league])} level={3}>
      <ul className="flex flex-col">
        {standings.rows.map((row, index) => (
          <li key={index} className="flex min-h-11 items-center gap-3 border-b border-line last:border-b-0">
            <span className="w-4.5 shrink-0 text-[13px] font-bold text-ink-muted">{row.rank}</span>
            <TeamBadge team={row} size="sm" />
            <strong className="min-w-0 flex-1 truncate text-sm font-semibold">{row.name}</strong>
            <span aria-hidden="true" className="text-[13px] text-ink-secondary">
              {fr.esport.score(row.wins, row.losses)}
            </span>
            <span className="sr-only">{fr.esport.record(row.wins, row.losses)}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Notes({ data }: { data: EsportData }) {
  if (!data.leaguepedia && !data.staleSince) return null;
  return (
    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
      {data.staleSince ? <span>{fr.esport.staleSince(formatShortDay(data.staleSince), formatHour(data.staleSince))}</span> : null}
      {data.leaguepedia ? (
        <a href={LEAGUEPEDIA_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center underline hover:text-ink">
          {fr.esport.leaguepedia}
        </a>
      ) : null}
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
      {data.live.map((match) => (
        <LiveBanner key={match.id} match={match} />
      ))}
      {!hasMatches && data.live.length === 0 ? <p className="text-ink-secondary">{fr.esport.empty}</p> : null}
      {hasMatches || data.standings.length > 0 ? (
        <div className="flex flex-wrap items-start gap-4">
          {hasMatches ? (
            <div className="flex min-w-0 flex-[2_1_520px] flex-col gap-4">
              {data.upcoming.length > 0 ? <Upcoming matches={data.upcoming} /> : null}
              {data.results.length > 0 ? <Results matches={data.results} /> : null}
            </div>
          ) : null}
          {data.standings.length > 0 ? (
            <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
              {data.standings.map((standings) => (
                <StandingsCard key={standings.league} standings={standings} />
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
      <Notes data={data} />
    </Frame>
  );
}

/** Shown while the block loads for the first time, the picker already there. */
export function EsportSkeleton({ league }: { league: LeagueKey | null }) {
  return (
    <Frame league={league ?? DEFAULT_LEAGUE}>
      <div role="status" className="flex flex-wrap items-start gap-4">
        <span className="sr-only">{fr.esport.loading}</span>
        <Skeleton className="h-80 min-w-0 flex-[2_1_520px]" />
        <Skeleton className="h-80 min-w-0 flex-[1_1_300px]" />
      </div>
    </Frame>
  );
}
