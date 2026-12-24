import { ChampionIcon } from "@/components/ui/champion-icon";
import { EmptyCard, ProblemCard } from "@/components/ui/section-state";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { formatAgo, formatDayName } from "@/lib/dates";
import { getChampionsByKey, getGameVersion, getItems, getRunes, getSummonerSpells, type GameItem } from "@/lib/ddragon";
import { formatDecimal, formatDuration, formatPercent, formatSigned, kdaInk } from "@/lib/format";
import { fr } from "@/lib/i18n/fr";
import { DEFAULT_MATCHES, MATCHES_STEP, MAX_MATCHES, profileHref, type ProfileTab, type Queue } from "@/lib/queues";
import { groupByDay } from "../days";
import { csPerMinute, detailOf, killParticipation, opponentOf, type Lookups } from "../detail";
import { getMatches } from "../queries";
import { resultOf } from "../results";
import type { MatchRow } from "../types";
import { GameIconSlot } from "./game-icon";
import { Items } from "./items";
import { MatchDisclosure } from "./match-disclosure";
import { MoreLink } from "./more-link";
import { TipsProvider } from "./tips";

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

/** A figure on its own small coloured plate: LP of a match, record and LP of a day. */
const PLATE = "rounded-md px-2 font-semibold";
// A wash of the result's colour: the surface tones of a row are too close to the page to show on it.
const WON = "bg-win/15 text-win";
const LOST = "bg-loss/15 text-loss";

// On a phone a row is three lines, each of these blocks one of them. From 640 px the blocks are not
// drawn and their content joins the single line of the row.
const PHONE_LINE = "max-sm:flex max-sm:w-full max-sm:items-center sm:contents";

/** What every row needs besides its match. */
type RowContext = {
  puuid: string;
  version: string;
  lookups: Lookups;
};

function Match({ match, puuid, version, lookups }: RowContext & { match: MatchRow }) {
  const result = resultOf(match);
  const kda = match.deaths > 0 ? (match.kills + match.assists) / match.deaths : null;
  const ratio = <span className={kdaInk(kda)}>{kda === null ? stats.perfectKda : stats.kda(formatDecimal(kda))}</span>;
  // A few minutes of play say nothing about how the player did.
  const showRatio = !match.remake;
  const champion = lookups.champions.get(match.championId);
  const score = text.score(match.kills, match.deaths, match.assists);
  const detail = detailOf(match, puuid, lookups);
  const me = match.players?.find((player) => player.puuid === puuid);
  const kp = me && match.players ? killParticipation(me, match.players) : null;
  const opponent = me && match.players ? opponentOf(me, match.players) : null;
  const opponentChampion = opponent ? lookups.champions.get(opponent.championId) : undefined;
  const spells = me ? me.summonerSpells.map((id) => lookups.spells.get(id)) : [];
  const keystone = me && lookups.runes.get(me.keystone);
  const secondary = me && lookups.runes.get(me.secondaryStyle);
  const row = (
    <>
      <div className={cn(PHONE_LINE, "max-sm:gap-3")}>
        <div className="flex flex-col gap-1 text-xs max-sm:min-w-0 sm:w-27">
          <strong className={cn("text-[13px] font-semibold", result.ink)}>{result.label}</strong>
          {/* On a dark plate: the tinted row alone leaves the figure hard to read. */}
          {match.lpChange !== null && !match.remake ? <span className={cn(PLATE, "self-start bg-canvas", result.ink)}>{text.lp(formatSigned(match.lpChange))}</span> : null}
          <span className="text-ink-secondary">{text.queues[match.queueId] ?? text.otherQueue}</span>
          <span className="text-ink-muted max-sm:min-[360px]:whitespace-nowrap">{text.when(formatAgo(match.endedAt), formatDuration(match.durationSeconds))}</span>
        </div>
        <ChampionIcon version={version} championId={champion?.id ?? match.championName} size={40} className="size-10" />
        <span className="sr-only">{champion?.name ?? match.championName}</span>
        {opponent ? (
          // After the items on a wide screen, at the right end of the first line on a phone.
          <div className="flex shrink-0 items-center gap-2 max-sm:ml-auto sm:order-last sm:flex-1 sm:justify-center">
            <span aria-hidden="true" className="text-xs text-ink-muted">
              {text.versus}
            </span>
            <ChampionIcon version={version} championId={opponentChampion?.id ?? opponent.championName} size={40} className="size-10" />
            <span className="sr-only">{text.versusSpoken(opponentChampion?.name ?? opponent.championName)}</span>
          </div>
        ) : null}
      </div>
      <div className={cn(PHONE_LINE, "max-sm:gap-4")}>
        <div className="flex w-36 flex-col gap-1">
          <strong className="font-display text-lg font-semibold">{score}</strong>
          {showRatio ? (
            <span className="text-xs text-ink-muted">
              {ratio}
              {kp === null ? null : text.afterRatio(text.kp(formatPercent(kp)))}
            </span>
          ) : null}
        </div>
        <div className="flex w-20 flex-col gap-1 text-xs text-ink-secondary">
          <span>{text.cs(match.cs)}</span>
          <span className="text-ink-muted">{text.csRate(formatDecimal(csPerMinute(match.cs, match.durationSeconds)))}</span>
        </div>
      </div>
      {/* One block: the spells and the runes stay on the line of the items. On a phone it is the third line. */}
      <div className="flex shrink-0 items-center gap-3 max-sm:w-full">
        {me ? (
          <div className="flex shrink-0 gap-1">
            <div className="flex flex-col gap-1">
              {spells.map((spell, slot) => (
                <GameIconSlot key={slot} kind="spell" icon={spell} version={version} size="row" />
              ))}
            </div>
            {keystone || secondary ? (
              <div className="flex flex-col gap-1">
                <GameIconSlot kind="keystone" icon={keystone} version={version} size="row" />
                <GameIconSlot kind="tree" icon={secondary} version={version} size="row" />
              </div>
            ) : null}
          </div>
        ) : null}
        <Items version={version} items={match.items} size="row" />
      </div>
    </>
  );
  return (
    <li className={cn("overflow-hidden rounded-xl border border-inset", result.row)}>
      {detail ? (
        <MatchDisclosure label={text.detail.toggle(champion?.name ?? match.championName, score)} detail={detail} version={version}>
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
  /** The open tab of the profile: the link to a longer list keeps it. */
  tab: ProfileTab;
  /** How many matches to list: the default, or more once the player asked for them. */
  count: number;
  /** Address of the profile, without a query: where the link to a longer list points. */
  path: string;
  /**
   * Another read of the same matches, already on its way. The list waits for it, so that the
   * backend finds the matches in its database instead of asking Riot for them a second time.
   */
  after?: Promise<unknown>;
};

/**
 * What Data Dragon says of the items these matches show, and of no other: the table goes to the
 * browser once for the whole list, where the same item sits in many rows.
 */
function itemsOf(matches: MatchRow[], known: Map<number, GameItem>): Record<number, GameItem> {
  const used: Record<number, GameItem> = {};
  for (const match of matches) {
    for (const id of [...match.items, ...(match.players ?? []).flatMap((player) => player.items)]) {
      const item = known.get(id);
      if (item) used[id] = item;
    }
  }
  return used;
}

/** The last matches of a queue, grouped by the day they ended on, each day with its record. */
export async function MatchList({ puuid, userId, queue, tab, count, path, after }: MatchListProps) {
  await after;
  const version = getGameVersion();
  // Names and images of Data Dragon, kept an hour: asked for at once, awaited when the rows are drawn.
  const tables = version.then((latest) => Promise.all([getChampionsByKey(latest), getSummonerSpells(latest), getRunes(latest), getItems(latest)]));
  const asked = await getMatches(puuid, queue, count, userId);
  // A longer list that fails should not take away the matches already on screen: the list of
  // before is read again, and the link stays to try once more. Its matches are in the backend's
  // database; only its list of IDs, kept five minutes, may have to be asked from Riot again.
  const shown = typeof asked === "string" && count > DEFAULT_MATCHES ? await getMatches(puuid, queue, count - MATCHES_STEP, userId) : asked;
  if (typeof shown === "string") {
    return <ProblemCard title={text.title} problem={shown} />;
  }
  const { matches, lpGroups } = shown;
  const problem = typeof asked === "string" ? asked : null;
  // At the longest length the backend only says "more" for a list it cut short to spare the
  // key: the same address then brings the rest.
  const more = problem !== null || shown.hasMore;
  if (matches.length === 0 && problem) {
    return <ProblemCard title={text.title} problem={problem} />;
  }
  if (matches.length === 0) {
    return <EmptyCard title={text.title}>{text.empty}</EmptyCard>;
  }
  const [champions, spells, runes, items] = await tables;
  const context: RowContext = { puuid, version: await version, lookups: { champions, spells, runes } };
  return (
    <TipsProvider items={itemsOf(matches, items)}>
      <section aria-labelledby={HEADING_ID} className="flex flex-col gap-4">
        <h2 id={HEADING_ID} className="sr-only">
          {text.title}
        </h2>
        {groupByDay(matches, lpGroups).map((day) => (
          <div key={day.date} className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3 py-1">
              <h3 className="font-display text-base font-semibold">{formatDayName(day.date)}</h3>
              {day.wins + day.losses > 0 ? (
                <span className="flex items-center gap-2 text-[13px]">
                  <span className={cn(PLATE, WON)}>{text.dayWins(day.wins)}</span>
                  <span className={cn(PLATE, LOST)}>{text.dayLosses(day.losses)}</span>
                  {day.lp === null ? null : (
                    // Blue for LP won over the day, red for LP lost, grey for none either way.
                    <span className={cn(PLATE, day.lp > 0 ? WON : day.lp < 0 ? LOST : "bg-raised text-ink-muted")}>
                      {text.lp(formatSigned(day.lp))}
                    </span>
                  )}
                </span>
              ) : null}
            </div>
            <ul className="flex flex-col gap-2">
              {day.matches.map((match) => (
                <Match key={match.matchId} match={match} {...context} />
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
        {more ? <MoreLink href={profileHref(path, { queue, tab, matches: problem ? count : Math.min(count + MATCHES_STEP, MAX_MATCHES) })} /> : null}
      </section>
    </TipsProvider>
  );
}
