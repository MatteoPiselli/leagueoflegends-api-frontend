import Image from "next/image";
import { ChampionIcon } from "@/components/ui/champion-icon";
import { EmptyCard, ProblemCard } from "@/components/ui/section-state";
import { Skeleton } from "@/components/ui/skeleton";
import { WinLoss } from "@/components/ui/win-loss";
import { cn } from "@/lib/cn";
import { formatAgo, formatDayName } from "@/lib/dates";
import { getChampionsByKey, getGameVersion, itemUrl, type Champion } from "@/lib/ddragon";
import { formatDecimal, formatDuration, formatSigned } from "@/lib/format";
import { fr } from "@/lib/i18n/fr";
import type { Queue } from "@/lib/queues";
import { groupByDay } from "../days";
import { getMatches } from "../queries";
import type { MatchRow } from "../types";

const text = fr.profile.matches;
const stats = fr.profile.stats;
/** A profile draws one list of matches: its heading can carry a fixed id. */
const HEADING_ID = "matches-title";

/** How a result is drawn. The word is always written: the color only helps the eye. */
const RESULTS = {
  win: { label: text.results.win, row: "bg-win-surface", ink: "text-win" },
  loss: { label: text.results.loss, row: "bg-loss-surface", ink: "text-loss" },
  remake: { label: text.results.remake, row: "bg-surface", ink: "text-ink-secondary" },
} as const;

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

/** The seven slots of a match, the trinket set a little apart. Decorative: Data Dragon gives no name here. */
function Items({ version, items }: { version: string; items: number[] }) {
  return (
    <div aria-hidden="true" className="flex min-w-45 flex-1 gap-1">
      {items.map((item, slot) => {
        const url = itemUrl(version, item);
        return (
          <span key={slot} className={cn("block size-7 shrink-0 overflow-hidden rounded-md bg-line-strong", slot === items.length - 1 && "ml-1")}>
            {url ? <Image src={url} alt="" width={28} height={28} sizes="28px" className="size-full" /> : null}
          </span>
        );
      })}
    </div>
  );
}

function Match({ match, version, champion }: { match: MatchRow; version: string; champion: Champion | undefined }) {
  const result = RESULTS[match.remake ? "remake" : match.win ? "win" : "loss"];
  const ratio = match.deaths > 0 ? stats.kda(formatDecimal((match.kills + match.assists) / match.deaths)) : stats.perfectKda;
  // A few minutes of play say nothing about how the player did.
  const showRatio = !match.remake;
  return (
    <li className={cn("flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-inset px-4 py-3", result.row)}>
      <div className="flex w-27 flex-col gap-0.5 text-xs">
        <strong className={cn("text-[13px] font-semibold", result.ink)}>{result.label}</strong>
        {match.lpChange !== null && !match.remake ? <span className={cn("font-bold", result.ink)}>{text.lp(formatSigned(match.lpChange))}</span> : null}
        <span className="text-ink-secondary">{text.queues[match.queueId] ?? text.otherQueue}</span>
        <span className="text-ink-muted">{text.when(formatAgo(match.endedAt), formatDuration(match.durationSeconds))}</span>
      </div>
      <ChampionIcon version={version} championId={champion?.id ?? match.championName} size={40} className="size-10 rounded-[10px]" />
      <div className="flex w-27 flex-col gap-0.5">
        <span className="sr-only">{champion?.name ?? match.championName}</span>
        <strong className="font-display text-[17px] font-semibold">{text.score(match.kills, match.deaths, match.assists)}</strong>
        {showRatio ? <span className="text-xs text-ink-muted">{ratio}</span> : null}
      </div>
      <div className="flex w-20 flex-col gap-0.5 text-xs text-ink-secondary">
        <span>{text.cs(match.cs)}</span>
        <span>{text.vision(match.visionScore)}</span>
      </div>
      <Items version={version} items={match.items} />
    </li>
  );
}

type MatchListProps = {
  puuid: string;
  userId: string;
  queue: Queue;
  /**
   * Another read of the same matches, already on its way. The list waits for it, so that the
   * backend finds the matches in its database instead of asking Riot for them a second time.
   */
  after?: Promise<unknown>;
};

/** The last matches of a queue, grouped by the day they ended on, each day with its record. */
export async function MatchList({ puuid, userId, queue, after }: MatchListProps) {
  await after;
  const [matches, version] = await Promise.all([getMatches(puuid, queue, userId), getGameVersion()]);
  if (typeof matches === "string") {
    return <ProblemCard title={text.title} problem={matches} />;
  }
  if (matches.length === 0) {
    return <EmptyCard title={text.title}>{text.empty}</EmptyCard>;
  }
  const champions = await getChampionsByKey(version);
  return (
    <section aria-labelledby={HEADING_ID} className="flex flex-col gap-4">
      <h2 id={HEADING_ID} className="sr-only">
        {text.title}
      </h2>
      {groupByDay(matches).map((day) => (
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
              <Match key={match.matchId} match={match} version={version} champion={champions.get(match.championId)} />
            ))}
          </ul>
        </div>
      ))}
      {/* Only ranked matches carry LP: the note would say nothing under normal games. */}
      {queue === "normal" ? null : <p className="text-xs text-ink-muted">{text.lpNote}</p>}
    </section>
  );
}
