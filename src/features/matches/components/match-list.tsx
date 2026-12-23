import type { ReactNode } from "react";
import { ChampionIcon } from "@/components/ui/champion-icon";
import { EmptyCard, ProblemCard } from "@/components/ui/section-state";
import { Skeleton } from "@/components/ui/skeleton";
import { WinLoss } from "@/components/ui/win-loss";
import { cn } from "@/lib/cn";
import { formatAgo, formatDayName } from "@/lib/dates";
import { getChampionsByKey, getGameVersion, getRunes, getSummonerSpells } from "@/lib/ddragon";
import { formatDecimal, formatDuration, formatSigned } from "@/lib/format";
import { fr } from "@/lib/i18n/fr";
import { DEFAULT_MATCHES, MATCHES_STEP, MAX_MATCHES, matchHref, queueHref, type Queue } from "@/lib/queues";
import { groupByDay } from "../days";
import { detailOf, type Lookups } from "../detail";
import { getMatch, getMatches } from "../queries";
import { resultOf } from "../results";
import type { MatchRow } from "../types";
import { Items } from "./items";
import { MatchDisclosure } from "./match-disclosure";
import { MoreLink } from "./more-link";

const text = fr.profile.matches;
const stats = fr.profile.stats;
/** A profile draws one list of matches: its heading can carry a fixed id. */
const HEADING_ID = "matches-title";

export function MatchListSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-2">
      <span className="sr-only">{stats.loading(text.title)}</span>
      <Skeleton className="mb-1 h-6 w-32" />
      {Array.from({ length: 5 }, (_, index) => (
        <Skeleton key={index} className="h-20 rounded-xl" />
      ))}
    </div>
  );
}

/** What every row needs besides its match. */
type RowContext = {
  puuid: string;
  version: string;
  lookups: Lookups;
  /** Address of the profile, without a query. */
  path: string;
};

function Match({ match, linked, puuid, version, lookups, path }: RowContext & { match: MatchRow; linked?: boolean }) {
  const result = resultOf(match);
  const ratio = match.deaths > 0 ? stats.kda(formatDecimal((match.kills + match.assists) / match.deaths)) : stats.perfectKda;
  // A few minutes of play say nothing about how the player did.
  const showRatio = !match.remake;
  const champion = lookups.champions.get(match.championId);
  const score = text.score(match.kills, match.deaths, match.assists);
  const detail = detailOf(match, puuid, lookups);
  const row = (
    <>
      <div className="flex w-27 flex-col gap-0.5 text-xs">
        <strong className={cn("text-[13px] font-semibold", result.ink)}>{result.label}</strong>
        {match.lpChange !== null && !match.remake ? <span className={cn("font-bold", result.ink)}>{text.lp(formatSigned(match.lpChange))}</span> : null}
        <span className="text-ink-secondary">{text.queues[match.queueId] ?? text.otherQueue}</span>
        <span className="text-ink-muted">{text.when(formatAgo(match.endedAt), formatDuration(match.durationSeconds))}</span>
      </div>
      <ChampionIcon version={version} championId={champion?.id ?? match.championName} size={40} className="size-10 rounded-[10px]" />
      <div className="flex w-27 flex-col gap-0.5">
        <span className="sr-only">{champion?.name ?? match.championName}</span>
        <strong className="font-display text-[17px] font-semibold">{score}</strong>
        {showRatio ? <span className="text-xs text-ink-muted">{ratio}</span> : null}
      </div>
      <div className="flex w-20 flex-col gap-0.5 text-xs text-ink-secondary">
        <span>{text.cs(match.cs)}</span>
        <span>{text.vision(match.visionScore)}</span>
      </div>
      <Items version={version} items={match.items} size="row" className="min-w-45 flex-1" />
    </>
  );
  return (
    <li className={cn("overflow-hidden rounded-xl border border-inset", result.row)}>
      {detail ? (
        <MatchDisclosure label={text.detail.toggle(champion?.name ?? match.championName, score)} detail={detail} version={version} href={matchHref(path, match.matchId)} linked={linked}>
          {row}
        </MatchDisclosure>
      ) : (
        // No detail to unfold (players unread, or a mode without two teams): the row alone.
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3">{row}</div>
      )}
    </li>
  );
}

type MatchListProps = {
  puuid: string;
  userId: string;
  queue: Queue;
  /** How many matches to list: the default, or more once the player asked for them. */
  count: number;
  /** Address of the profile, without a query: where the link to a longer list points. */
  path: string;
  /** The match a link asked for: it is drawn unfolded, read apart when the list does not hold it. */
  open?: string | null;
  /**
   * Another read of the same matches, already on its way. The list waits for it, so that the
   * backend finds the matches in its database instead of asking Riot for them a second time.
   */
  after?: Promise<unknown>;
};

/** The last matches of a queue, grouped by the day they ended on, each day with its record. */
export async function MatchList({ puuid, userId, queue, count, path, open = null, after }: MatchListProps) {
  await after;
  const version = getGameVersion();
  // Names and images of Data Dragon, kept an hour: asked for at once, awaited when the rows are drawn.
  const tables = version.then((latest) => Promise.all([getChampionsByKey(latest), getSummonerSpells(latest), getRunes(latest)]));
  const asked = await getMatches(puuid, queue, count, userId);
  // A longer list that fails should not take away the matches already on screen: the list of
  // before is read again, and the link stays to try once more. Its matches are in the backend's
  // database; only its list of IDs, kept five minutes, may have to be asked from Riot again.
  const shown = typeof asked === "string" && count > DEFAULT_MATCHES ? await getMatches(puuid, queue, count - MATCHES_STEP, userId) : asked;
  const matches = typeof shown === "string" ? [] : shown.matches;
  // A link may point to a match of another queue, or older than the list: it is read on its own.
  const linked = open !== null && !matches.some((match) => match.matchId === open) ? await getMatch(open, puuid, userId) : null;
  const [champions, spells, runes] = await tables;
  const context: RowContext = { puuid, version: await version, lookups: { champions, spells, runes }, path };
  // Under the heading of the list it is a third-level title; above a card that stands for the list, a second-level one.
  const linkedMatch = (Heading: "h2" | "h3") =>
    linked === null ? null : typeof linked === "string" ? (
      <p role="status" className="text-[13px] text-ink-secondary">
        {text.linked.problems[linked]}
      </p>
    ) : (
      <div className="flex flex-col gap-2">
        <Heading className="px-0.5 py-1.5 font-display text-[15px] font-semibold">{text.linked.title}</Heading>
        <ul className="flex flex-col gap-2">
          <Match match={linked} linked {...context} />
        </ul>
      </div>
    );
  /** A card that stands for the whole list, under the match of the link when there is one. */
  const alone = (card: ReactNode) =>
    linked !== null ? (
      <div className="flex flex-col gap-4">
        {linkedMatch("h2")}
        {card}
      </div>
    ) : (
      card
    );
  if (typeof shown === "string") {
    return alone(<ProblemCard title={text.title} problem={shown} />);
  }
  const problem = typeof asked === "string" ? asked : null;
  // At the longest length the backend only says "more" for a list it cut short to spare the
  // key: the same address then brings the rest.
  const more = problem !== null || shown.hasMore;
  if (matches.length === 0 && problem) {
    return alone(<ProblemCard title={text.title} problem={problem} />);
  }
  if (matches.length === 0) {
    return alone(<EmptyCard title={text.title}>{text.empty}</EmptyCard>);
  }
  return (
    <section aria-labelledby={HEADING_ID} className="flex flex-col gap-4">
      <h2 id={HEADING_ID} className="sr-only">
        {text.title}
      </h2>
      {linkedMatch("h3")}
      {groupByDay(matches, shown.lpGroups).map((day) => (
        <div key={day.date} className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3 px-0.5 py-1.5">
            <h3 className="font-display text-[15px] font-semibold">{formatDayName(day.date)}</h3>
            {day.wins + day.losses > 0 ? (
              <span className="text-[13px] text-ink-muted">
                <WinLoss wins={day.wins} losses={day.losses} />
                {day.lp === null ? null : ` · ${text.lp(formatSigned(day.lp))}`}
              </span>
            ) : null}
          </div>
          <ul className="flex flex-col gap-2">
            {day.matches.map((match) => (
              <Match key={match.matchId} match={match} linked={match.matchId === open} {...context} />
            ))}
          </ul>
        </div>
      ))}
      {/* Only ranked matches carry LP: the note would say nothing under normal games. */}
      {queue === "normal" ? null : <p className="text-xs text-ink-muted">{text.lpNote}</p>}
      {problem ? (
        <p role="status" className="text-[13px] text-ink-secondary">
          {text.moreProblems[problem]}
        </p>
      ) : null}
      {more ? <MoreLink href={queueHref(path, queue, problem ? count : Math.min(count + MATCHES_STEP, MAX_MATCHES))} /> : null}
    </section>
  );
}
