import { Card } from "@/components/ui/card";
import { ChampionIcon } from "@/components/ui/champion-icon";
import { EmptyCard, ProblemCard, SkeletonCard } from "@/components/ui/section-state";
import { Winrate } from "@/components/ui/winrate";
import { getChampionsByKey, getGameVersion } from "@/lib/ddragon";
import { formatDecimal } from "@/lib/format";
import { fr } from "@/lib/i18n/fr";
import type { Queue } from "@/lib/queues";
import { getChampionStats } from "../queries";

const text = fr.profile.champions;
const stats = fr.profile.stats;
/** The card lists the most played champions, not all of them. */
const SHOWN = 5;

export function ChampionsSkeleton() {
  return <SkeletonCard title={text.title} rows={SHOWN} row="h-11" />;
}

type ChampionsCardProps = {
  puuid: string;
  userId: string;
  queue: Queue;
  /**
   * Another read of the same matches, already on its way. The card waits for it, so that the
   * backend finds the matches in its database instead of asking Riot for them a second time.
   */
  after?: Promise<unknown>;
};

/** The champions the player picked most over the last matches of a queue, or of all of them. */
export async function ChampionsCard({ puuid, userId, queue, after }: ChampionsCardProps) {
  await after;
  const [list, version] = await Promise.all([getChampionStats(puuid, queue, userId), getGameVersion()]);
  if (typeof list === "string") {
    return <ProblemCard title={text.title} problem={list} />;
  }
  const scope = stats.scope(fr.profile.queues.scopes[queue], list.games);
  if (list.champions.length === 0) {
    return (
      <EmptyCard title={text.title} aside={scope}>
        {text.empty}
      </EmptyCard>
    );
  }
  const champions = await getChampionsByKey(version);
  return (
    <Card title={text.title} aside={scope}>
      <ul className="flex flex-col gap-1">
        {list.champions.slice(0, SHOWN).map((champion) => {
          const known = champions.get(champion.championId);
          return (
            <li key={champion.championId} className="flex min-h-11 items-center gap-3">
              <ChampionIcon version={version} championId={known?.id ?? champion.championName} size={40} className="size-10 rounded-[10px]" />
              <div className="flex min-w-0 flex-1 flex-col">
                <strong className="truncate font-semibold">{known?.name ?? champion.championName}</strong>
                <span className="text-xs text-ink-muted">
                  {champion.kda === null ? stats.perfectKda : stats.kda(formatDecimal(champion.kda))} · {stats.cs(formatDecimal(champion.csPerMinute))}
                </span>
              </div>
              <div className="flex flex-col items-end">
                <Winrate value={champion.winrate} />
                {/* Across every queue the games of one champion are spread too thin to mean much: the winrate stands alone. */}
                {queue === "all" ? null : <span className="text-xs text-ink-muted">{stats.games(champion.games)}</span>}
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
